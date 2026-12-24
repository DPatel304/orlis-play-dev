import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/app.js';
import { openDb } from '../src/db.js';
import { weekStart, weekIndex, featuredIds } from '../src/weekly.js';
import * as weeklyModule from '../src/weekly.js';
const weeklyOf = weeklyModule.weekly;
import { ITEMS, GIFTS, weekItems, weekGifts, wearOf, CLOSET_HATS, CLOSET_FREE } from '../src/gifts.js';

test('a week starts on Monday; featured takes turns each week, the owner\'s pins first', () => {
  const wed = new Date(2026, 10, 18, 15), mon = weekStart(wed);
  assert.equal(mon.getDay(), 1); assert.equal(mon.getDate(), 16);
  assert.equal(weekStart(new Date(2026, 10, 22, 23)).getTime(), mon.getTime(), 'Sunday night is the same week');
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const w1 = featuredIds(ids, [], wed, 3), w2 = featuredIds(ids, [], new Date(2026, 10, 25), 3);
  assert.equal(w1.length, 3);
  assert.notDeepEqual(w1, w2, 'a new few next week');
  assert.deepEqual(featuredIds(ids, [], new Date(2026, 10, 20), 3), w1, 'the same all week');
  assert.equal(featuredIds(ids, ['g', 'gone'], wed, 3)[0], 'g', 'a pin comes first (and a pin for a game that\'s gone is skipped)');
});

/* ---------- the week's gifts (0106, 0107) ---------- */
test('a week picks three different items; no item twice in a week; a new three next week; the same all week', () => {
  const none = new Set();
  const w = weekItems(2900, none);
  assert.equal(w.length, GIFTS);
  assert.equal(new Set(w).size, 3, 'three different items');
  assert.ok(w.every(id => ITEMS.some(i => i.id === id)));
  assert.deepEqual(weekItems(2900, none), w, 'the same all week');
  assert.notDeepEqual(weekItems(2901, none), w, 'a new three next week');
  /* the same week, a different day: the same items (weekIndex is per week) */
  assert.equal(weekIndex(new Date(2026, 11, 7, 9)), weekIndex(new Date(2026, 11, 13, 22)));
  assert.equal(weekIndex(new Date(2026, 11, 14, 1)), weekIndex(new Date(2026, 11, 7)) + 1);
});

test('every item comes round within ten weeks for a family with nothing (the library is 30, three a week)', () => {
  const seen = new Set();
  for (let k = 0; k < ITEMS.length / GIFTS; k++) for (const id of weekItems(3000 + k, new Set())) seen.add(id);
  assert.equal(seen.size, ITEMS.length);
});

test('missed gifts come back: the rotation prefers what the family has not got, and never offers what it has', () => {
  const had = new Set(['party-hat', 'sun-hat', 'bow-tie']);
  for (let k = 0; k < 8; k++){
    const w = weekItems(3000 + k, had);
    assert.ok(w.every(id => !had.has(id)), 'nothing the family has');
    assert.equal(new Set(w).size, w.length);
  }
  /* a family that missed a whole week still gets it later: collect over weeks and nothing stays missing */
  const got = new Set(had);
  for (let k = 0; k < 14; k++) for (const id of weekItems(3000 + k, got)) got.add(id);
  assert.equal(got.size, ITEMS.length, 'everything comes round in the end');
  /* when a family has nearly everything, fewer gifts (never a repeat); with everything, none */
  const nearly = new Set(ITEMS.slice(0, ITEMS.length - 2).map(i => i.id));
  assert.equal(weekItems(3000, nearly).length, 2);
  assert.equal(weekItems(3000, new Set(ITEMS.map(i => i.id))).length, 0);
});

test('two gifts go with the first two featured games and one is for any game; fewer featured games leave more any-game gifts', () => {
  const g = weekGifts({ weekIdx: 2900, featured: ['pop-party', 'ptero-flight', 'leaf-pile'] });
  assert.deepEqual(g.map(x => x.game), ['pop-party', 'ptero-flight', null], 'two featured games and the any-game gift (a third featured game is not required nor used)');
  assert.deepEqual(g.map(x => x.n), [1, 2, 3]);
  assert.ok(g.every(x => ITEMS.find(i => i.id === x.item).slot === x.slot));
  assert.deepEqual(weekGifts({ weekIdx: 2900, featured: ['pop-party'] }).map(x => x.game), ['pop-party', null, null]);
  assert.deepEqual(weekGifts({ weekIdx: 2900, featured: [] }).map(x => x.game), [null, null, null]);
});

test('what a child wears: one item for each of the four spots, an item of that spot, only from the wardrobe', () => {
  assert.deepEqual(wearOf(null), {});
  assert.deepEqual(wearOf({ hat: 'party-hat', face: 'star-glasses', neck: 'bow-tie', back: 'cape' }), { hat: 'party-hat', face: 'star-glasses', neck: 'bow-tie', back: 'cape' });
  assert.deepEqual(wearOf({ hat: null, face: '' }), {});
  assert.throws(() => wearOf({ hat: 'bow-tie' }), /bad_wear/, 'a bow tie is not a hat');
  assert.throws(() => wearOf({ eyes: 'star-glasses' }), /bad_wear/, 'the spots have their own names');
  assert.throws(() => wearOf({ hat: 'party-hat' }, new Set()), /not_owned/);
  assert.deepEqual(wearOf({ hat: 'party-hat' }, new Set(['party-hat'])), { hat: 'party-hat' });
});

/* ---------- the server ---------- */
async function server(){
  const s = await start({ dataDir: mkdtempSync(join(tmpdir(), 'orlis-week-')), port: 0, discoveryPort: false, tailscaleJoin: () => true });
  const call = async (method, path, body, token, manage) => {
    const r = await fetch(`http://127.0.0.1:${s.port}${path}`, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(manage ? { 'X-Orlis-Manage': s.manageKey } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, ...(await r.json()) };
  };
  return { s, call };
}

test('rounds reported from Orlis Play are kept for the management page; made-up ids are refused; the owner features a game', async () => {
  const { s, call } = await server();
  try {
    const me = await call('POST', '/api/signup', { email: 'deep@example.com', password: 'correct horse', name: 'Deep', adult: true });
    assert.equal((await call('POST', '/api/plays', { gameId: 'pop-party', value: 40, secs: 90, players: 2 }, me.token)).ok, true);
    assert.equal((await call('POST', '/api/plays', { gameId: '../nope', secs: 5 }, me.token)).status, 400, 'a made-up game id is refused');
    assert.equal((await call('POST', '/api/plays', { gameId: 'pop-party' })).status, 401, 'signed in only');
    assert.equal((await call('POST', '/api/store/pop-party/feature', { on: true }, me.token, false)).featured, true, 'the owner (signed in) features a game');
    const st = await call('GET', '/api/store', null, me.token);
    assert.ok(Array.isArray(st.featured));
    assert.ok((await call('GET', '/api/history', null, null, true)).history.some(x => x.what === 'featured'));
  } finally { await s.close(); }
});

test('the weekly challenges are gone from the server: no endpoint, no trophies table, old data left harmless (0106)', async () => {
  const { s, call } = await server();
  try {
    const me = await call('POST', '/api/signup', { email: 'deep@example.com', password: 'correct horse', name: 'Deep', adult: true });
    assert.equal((await call('GET', '/api/challenges', null, me.token)).status, 404, 'no challenges endpoint');
    assert.equal(weeklyModule.challenges, undefined); assert.equal(weeklyModule.progress, undefined);
  } finally { await s.close(); }
  /* a server from before: it has the trophies table with a star in it; opening it runs the migration and leaves everything else alone */
  const file = join(mkdtempSync(join(tmpdir(), 'orlis-mig-')), 'orlis.db');
  const db = openDb(file);
  db.exec("DROP TABLE wardrobe; ALTER TABLE households DROP COLUMN play_secs; ALTER TABLE households DROP COLUMN create_open; ALTER TABLE submissions DROP COLUMN made; ALTER TABLE households DROP COLUMN share_games; ALTER TABLE households DROP COLUMN share_blocked; ALTER TABLE profiles DROP COLUMN wear; UPDATE schema_version SET version = 18; CREATE TABLE trophies (household_id TEXT NOT NULL, week TEXT NOT NULL, challenge_id TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY (household_id, week, challenge_id))");
  db.exec("INSERT INTO trophies VALUES ('h', '2026-11-30', 'different', '2026-12-01T00:00:00Z'); INSERT INTO plays (household_id, account_id, game_id, at) VALUES ('h', 'a', 'pop-party', '2026-12-01T00:00:00Z')");
  db.close();
  const again = openDb(file);
  assert.equal(again.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'trophies'").get().n, 0, 'the trophies are gone');
  assert.equal(again.prepare('SELECT COUNT(*) AS n FROM plays').get().n, 1, 'the plays are still there');
  assert.equal(again.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'wardrobe'").get().n, 1, 'and the wardrobe is new');
  again.close();
});

test('a family starts with nothing; the week has three gifts; opening one puts it in the wardrobe, once; it is the whole family\'s; each child wears one item for each spot', async () => {
  const { s, call } = await server();
  try {
    const me = await call('POST', '/api/signup', { email: 'deep@example.com', password: 'correct horse', name: 'Deep', adult: true });
    const kid = await call('POST', '/api/profiles', { name: 'Mia', avatar: 'cube' }, me.token);
    assert.deepEqual(me.household.wardrobe, [], 'each family starts with nothing');
    assert.deepEqual(kid.wear, {});
    const g = await call('GET', '/api/gifts', null, me.token);
    assert.equal(g.gifts.length, 3);
    assert.equal(new Set(g.gifts.map(x => x.item)).size, 3, 'no item twice');
    assert.ok(g.gifts.every(x => x.opened === false));
    assert.deepEqual(g.wardrobe, []);
    assert.ok(g.gifts.slice(2).every(x => x.game === null), 'the third is for any game');
    /* an item that is not this week's, or not an item at all, is refused */
    const other = ITEMS.find(i => !g.gifts.some(x => x.item === i.id) && !CLOSET_FREE.includes(i.id)).id;
    assert.equal((await call('POST', '/api/wardrobe/unlock', { item: other }, me.token)).status, 400);
    assert.equal((await call('POST', '/api/wardrobe/unlock', { item: 'unicorn-horn' }, me.token)).status, 400);
    assert.equal((await call('POST', '/api/wardrobe/unlock', { item: g.gifts[0].item })).status, 401, 'signed in only');
    const open = await call('POST', '/api/wardrobe/unlock', { item: g.gifts[0].item }, me.token);
    assert.deepEqual([open.ok, open.fresh], [true, true]);
    assert.equal((await call('POST', '/api/wardrobe/unlock', { item: g.gifts[0].item }, me.token)).fresh, false, 'opening it again changes nothing');
    const after = await call('GET', '/api/gifts', null, me.token);
    assert.deepEqual(after.gifts.map(x => x.item), g.gifts.map(x => x.item), 'the same three all week, even after one is opened');
    assert.deepEqual(after.gifts.map(x => x.opened), [true, false, false]);
    assert.deepEqual(after.wardrobe, [g.gifts[0].item]);
    const mine = await call('GET', '/api/me', null, me.token);
    assert.deepEqual(mine.household.wardrobe, [g.gifts[0].item], 'the family\'s wardrobe comes with the profiles (the app keeps it for offline)');
    /* a child wears it: only what the family has, one for each spot */
    const it = ITEMS.find(i => i.id === g.gifts[0].item);
    const wear = await call('PATCH', `/api/profiles/${kid.id}`, { wear: { [it.slot]: it.id } }, me.token);
    assert.equal(wear.status, 200); assert.deepEqual(wear.wear, { [it.slot]: it.id });
    const bad = await call('PATCH', `/api/profiles/${kid.id}`, { wear: { [ITEMS.find(i => i.id === other).slot]: other } }, me.token);
    assert.equal(bad.status, 400, 'an item the family does not have'); assert.equal(bad.error, 'not_owned');
    assert.equal((await call('PATCH', `/api/profiles/${kid.id}`, { wear: { hat: 'bow-tie' } }, me.token)).status, 400, 'wrong spot');
    /* the closet's hats are every family's, gifts or not (0175) */
    const hat = await call('PATCH', `/api/profiles/${kid.id}`, { wear: { hat: CLOSET_HATS[0] } }, me.token);
    assert.equal(hat.status, 200, 'a closet hat needs no gift'); assert.equal(hat.wear.hat, CLOSET_HATS[0]);
    const pirate = { hat: 'pirate-hat', neck: 'neckerchief', back: 'parrot' };
    const dressed = await call('PATCH', `/api/profiles/${kid.id}`, { wear: pirate }, me.token);
    assert.equal(dressed.status, 200, 'an outfit\'s pieces need no gift (0182)'); assert.deepEqual(dressed.wear, pirate);
    await call('PATCH', `/api/profiles/${kid.id}`, { wear: { [it.slot]: it.id } }, me.token);
    const kept = (await call('GET', '/api/me', null, me.token)).profiles.find(p => p.id === kid.id);
    assert.deepEqual(kept.wear, { [it.slot]: it.id }, 'stored on that child\'s profile');
    assert.deepEqual((await call('PATCH', `/api/profiles/${kid.id}`, { name: 'Mia B' }, me.token)).wear, { [it.slot]: it.id }, 'a rename keeps what they wear');
    assert.deepEqual((await call('PATCH', `/api/profiles/${kid.id}`, { wear: {} }, me.token)).wear, {}, 'taking everything off');
    /* another family has its own wardrobe */
    const fam = await call('POST', '/api/invites', { household: 'new' }, me.token);
    const them = await call('POST', '/api/signup', { email: 'x@example.com', password: 'correct horse', name: 'Xi', adult: true, invite: fam.code });
    assert.deepEqual(them.household.wardrobe, []);
  } finally { await s.close(); }
});

test('the real week: opening this week\'s gift keeps it in this week\'s three; next week brings three new ones that exclude it; a gift missed comes back when the rotation is round again', () => {
  const file = join(mkdtempSync(join(tmpdir(), 'orlis-wk-')), 'orlis.db'), db = openDb(file);
  db.exec("INSERT INTO households (id, name, created_at) VALUES ('h', 'The Patels', '2026-01-01T00:00:00Z')");
  let day = new Date(2026, 11, 2, 10);                          /* (a Wednesday) */
  const wk = () => weeklyOf(db, { now: () => day });
  const a = { household_id: 'h' };
  const first = wk().giftsOf(a, [{ id: 'pop-party', name: 'Pop Party' }, { id: 'beat-bounce', name: 'Beat Bounce' }]);
  assert.equal(first.gifts.length, 3); assert.deepEqual(first.gifts.map(g => g.game), ['beat-bounce', 'pop-party', null], 'the first two of the week\'s featured games (the rotation takes turns by name)');
  /* the family opens one on Thursday: still one of the week's three, now opened */
  db.prepare('INSERT INTO wardrobe (household_id, item_id, week, game_id, at) VALUES (?, ?, ?, ?, ?)').run('h', first.gifts[0].item, first.week, first.gifts[0].game, '2026-12-03T10:00:00Z');
  day = new Date(2026, 11, 3, 10);
  const later = wk().giftsOf(a, [{ id: 'pop-party', name: 'Pop Party' }, { id: 'beat-bounce', name: 'Beat Bounce' }]);
  assert.deepEqual(later.gifts.map(g => g.item), first.gifts.map(g => g.item), 'the same three');
  assert.deepEqual(later.gifts.map(g => g.opened), [true, false, false]); assert.deepEqual(later.wardrobe, [first.gifts[0].item]);
  /* next week: three new ones, never the one the family has; the two it missed are in the pool again later */
  day = new Date(2026, 11, 9, 10);
  const next = wk().giftsOf(a, []);
  assert.ok(next.gifts.every(g => g.item !== first.gifts[0].item), 'not what they have');
  assert.ok(next.gifts.every(g => !g.opened));
  const seen = new Set(next.gifts.map(g => g.item));
  for (let k = 2; k < 16; k++){ day = new Date(2026, 11, 2 + 7 * k, 10); for (const g of wk().giftsOf(a, []).gifts) seen.add(g.item); }
  for (const missed of first.gifts.slice(1)) assert.ok(seen.has(missed.item), `${missed.item}, missed in the first week, comes back`);
  assert.ok(!seen.has(first.gifts[0].item), 'and what they opened never does');
  db.close();
});

test('hearts: a family hearts a game and lets it go; the Games page counts hearts and plays since the start', async () => {
  const { s, call } = await server();
  try {
    const me = await call('POST', '/api/signup', { email: 'deep@example.com', password: 'correct horse', name: 'Deep', adult: true });
    assert.equal((await call('POST', '/api/hearts', { gameId: 'pop-party', on: true }, me.token)).on, true);
    assert.equal((await call('POST', '/api/hearts', { gameId: 'pop-party', on: true }, me.token)).ok, true, 'twice is still one heart');
    assert.equal((await call('POST', '/api/hearts', { gameId: 'leaf-pile', on: true }, me.token)).ok, true);
    assert.equal((await call('POST', '/api/hearts', { gameId: 'leaf-pile', on: false }, me.token)).on, false);
    assert.equal((await call('POST', '/api/hearts', { gameId: '../x', on: true }, me.token)).status, 400, 'a made-up id is refused');
    assert.equal((await call('POST', '/api/hearts', { gameId: 'pop-party', on: true })).status, 401, 'signed in only');
    for (let i = 0; i < 3; i++) await call('POST', '/api/plays', { gameId: 'pop-party', secs: 60 }, me.token);
    /* a round left before its end is counted apart, never as a play */
    assert.equal((await call('POST', '/api/plays', { gameId: 'pop-party', secs: 20, left: true }, me.token)).ok, true);
    const gp = await call('GET', '/api/admin/games?per=200', null, null, true);
    const row = (id) => gp.rows.find(r => r.id === id);
    assert.equal(row('pop-party').hearts, 1); assert.equal(row('pop-party').all, 3);
    assert.deepEqual([row('pop-party').plays, row('pop-party').left], [3, 1], 'left early 7d, apart from the plays');
    if (row('leaf-pile')) assert.equal(row('leaf-pile').hearts, 0);
    const sorted = await call('GET', '/api/admin/games?sort=hearts&per=200', null, null, true);
    assert.equal(sorted.rows[0].id, 'pop-party', 'sorted by hearts, most first');
    assert.equal((await call('GET', '/api/admin/games/pop-party', null, null, true)).hearts, 1);
  } finally { await s.close(); }
});
