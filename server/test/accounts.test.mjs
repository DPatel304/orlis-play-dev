import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSocket } from 'node:dgram';
import { start } from '../src/app.js';
import { HELLO } from '../src/discovery.js';
import { LIMITS } from '../src/api.js';

/* A fresh server on a spare port, with its own empty data folder. */
async function fresh(opts = { everyoneCreates: false }){
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-'));
  const s = await start({ ...opts, dataDir, port: 0, discoveryPort: 0, name: 'Test Orlis' });
  const call = async (method, path, body, token) => {
    const r = await fetch(`http://127.0.0.1:${s.port}${path}`, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    return { status: r.status, ...(await r.json()) };
  };
  return { s, dataDir, call };
}
const grownUp = (email, extra = {}) => ({ email, password: 'correct horse', name: 'Sam', adult: true, device: 'Laptop', ...extra });

test('a new server asks to be set up; the first account is the owner and needs no invite', async () => {
  const { s, call } = await fresh();
  try {
    const hi = await call('GET', '/api/hello');
    assert.match(hi.id, /^[0-9a-f]{18}$/, 'the server\'s own id, for finding it again');
    delete hi.id;
    assert.deepEqual(hi, { status: 200, app: 'orlis', name: 'Test Orlis', version: '0.1.0', setup: true, invite: true, approval: false });
    const me = await call('POST', '/api/signup', grownUp('Parent@Example.com'));
    assert.equal(me.status, 201);
    assert.equal(me.account.role, 'owner');
    assert.equal(me.account.email, 'parent@example.com', 'emails are kept in lower case');
    assert.deepEqual(me.profiles.map(p => p.name), ['Sam'], 'their own profile comes with it');
    assert.ok(me.token.length >= 40);
    assert.equal((await call('GET', '/api/hello')).setup, false);
  } finally { await s.close(); }
});

test('for now everyone who joins makes games: any invite makes a creator, and the owner can still make one a player', async () => {
  const { s, call } = await fresh({});
  try {
    const owner = await call('POST', '/api/signup', grownUp('owner@example.com'));
    const fam = await call('POST', '/api/invites', { household: 'new' }, owner.token);
    assert.equal(fam.role, 'creator', 'an invite for a new family');
    const bro = await call('POST', '/api/signup', grownUp('bro@example.com', { invite: fam.code }));
    assert.equal(bro.account.role, 'creator');
    const mine = await call('POST', '/api/invites', { household: 'mine' }, bro.token);
    assert.equal(mine.status, 201, 'a grown-up can still bring in their own family');
    const wife = await call('POST', '/api/signup', grownUp('wife@example.com', { invite: mine.code }));
    assert.equal(wife.account.role, 'creator', 'and they make games too');
    const r = await call('POST', `/api/accounts/${wife.account.id}/role`, { role: 'player' }, owner.token);
    assert.equal(r.role, 'player');
  } finally { await s.close(); }
});

test('the server keeps its id when it restarts', async () => {
  const { s, dataDir, call } = await fresh({});
  const id = (await call('GET', '/api/hello')).id;
  await s.close();
  const again = await start({ dataDir, port: 0, discoveryPort: false });
  try {
    const r = await (await fetch(`http://127.0.0.1:${again.port}/api/hello`)).json();
    assert.equal(r.id, id);
  } finally { await again.close(); }
});

test('after that, joining needs an invite from the owner - used once, with its role', async () => {
  const { s, call } = await fresh();
  try {
    const owner = await call('POST', '/api/signup', grownUp('owner@example.com'));
    assert.equal((await call('POST', '/api/signup', grownUp('friend@example.com'))).error, 'bad_invite');
    const inv = await call('POST', '/api/invites', { role: 'creator', household: 'new' }, owner.token);
    assert.match(inv.code, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    const friend = await call('POST', '/api/signup', grownUp('friend@example.com', { invite: inv.code.toLowerCase().replace('-', ' ') }));
    assert.equal(friend.status, 201, 'typed any old way, the code still works');
    assert.equal(friend.account.role, 'creator');
    assert.equal((await call('POST', '/api/signup', grownUp('third@example.com', { invite: inv.code }))).error, 'bad_invite', 'once only');
    const list = await call('GET', '/api/invites', null, owner.token);
    assert.equal(list.invites[0].usedBy, 'friend@example.com');
    assert.equal((await call('POST', '/api/invites', { household: 'new' }, friend.token)).status, 403, 'only the owner invites a new family');
    assert.equal((await call('POST', '/api/invites', { role: 'creator' }, friend.token)).status, 403, 'only the owner makes a creator');
    assert.equal((await call('POST', '/api/invites', {}, friend.token)).status, 201, 'a parent can invite another grown-up into their own family');
  } finally { await s.close(); }
});

test('accounts are for grown-ups; profiles carry no contact details', async () => {
  const { s, call } = await fresh();
  try {
    assert.equal((await call('POST', '/api/signup', grownUp('a@example.com', { adult: false }))).error, 'adult');
    assert.equal((await call('POST', '/api/signup', grownUp('not-an-email'))).error, 'bad_email');
    assert.equal((await call('POST', '/api/signup', grownUp('a@example.com', { password: 'short' }))).error, 'short_password');
    const me = await call('POST', '/api/signup', grownUp('a@example.com'));
    for (const bad of ['kid@example.com', '07700 900123', 'https://x.y', '', 'x'.repeat(21)]){
      assert.equal((await call('POST', '/api/profiles', { name: bad }, me.token)).error, 'bad_name', `rejects ${JSON.stringify(bad)}`);
    }
    assert.equal((await call('POST', '/api/profiles', { name: 'Ollie', avatar: 'nope' }, me.token)).error, 'bad_avatar');
  } finally { await s.close(); }
});

test('a family manages its kids\' profiles - only its own', async () => {
  const { s, call } = await fresh();
  try {
    const me = await call('POST', '/api/signup', grownUp('a@example.com'));
    const kid = await call('POST', '/api/profiles', { name: 'Ollie', avatar: 'rocket' }, me.token);
    assert.equal(kid.status, 201);
    assert.equal((await call('PATCH', `/api/profiles/${kid.id}`, { avatar: 'dino' }, me.token)).avatar, 'dino');
    const other = await call('POST', '/api/signup', grownUp('b@example.com', { invite: (await call('POST', '/api/invites', { household: 'new' }, me.token)).code }));
    assert.equal((await call('DELETE', `/api/profiles/${kid.id}`, null, other.token)).status, 404, 'not another family\'s');
    assert.equal((await call('GET', '/api/me', null, me.token)).profiles.length, 2);
    for (let i = 2; i < LIMITS.profiles; i++) await call('POST', '/api/profiles', { name: `Kid ${String.fromCharCode(65 + i)}` }, me.token);
    assert.equal((await call('POST', '/api/profiles', { name: 'One more' }, me.token)).error, 'full');
    const solo = await call('GET', '/api/me', null, other.token);
    assert.equal((await call('DELETE', `/api/profiles/${solo.profiles[0].id}`, null, other.token)).error, 'last', 'keeps at least one');
  } finally { await s.close(); }
});

test('signing in and out; wrong passwords pause after a few tries', async () => {
  const { s, call } = await fresh();
  try {
    await call('POST', '/api/signup', grownUp('a@example.com'));
    const ok = await call('POST', '/api/signin', { email: 'A@example.com', password: 'correct horse', device: 'TV' });
    assert.equal(ok.status, 200);
    assert.equal((await call('GET', '/api/me', null, ok.token)).account.email, 'a@example.com');
    assert.equal((await call('POST', '/api/signin', { email: 'nobody@example.com', password: 'x' })).error, 'wrong', 'the same answer for no such account');
    for (let i = 0; i < LIMITS.tries; i++) assert.equal((await call('POST', '/api/signin', { email: 'a@example.com', password: 'wrong one' })).error, 'wrong');
    assert.equal((await call('POST', '/api/signin', { email: 'a@example.com', password: 'correct horse' })).error, 'paused');
    assert.equal((await call('POST', '/api/signout', null, ok.token)).ok, true);
    assert.equal((await call('GET', '/api/me', null, ok.token)).status, 401, 'signed out means signed out');
    assert.equal((await call('GET', '/api/me', null, 'made-up')).status, 401);
  } finally { await s.close(); }
});

test('passwords and session tokens are never stored as themselves', async () => {
  const { s, call } = await fresh();
  try {
    const me = await call('POST', '/api/signup', grownUp('a@example.com'));
    const row = s.db.prepare('SELECT password_hash FROM accounts').get();
    assert.match(row.password_hash, /^scrypt\$/);
    assert.ok(!row.password_hash.includes('correct horse'));
    const ses = s.db.prepare('SELECT token_hash FROM sessions').all();
    assert.ok(ses.every(x => x.token_hash !== me.token));
  } finally { await s.close(); }
});

test('the owner sets roles, but stays the owner', async () => {
  const { s, call } = await fresh();
  try {
    const owner = await call('POST', '/api/signup', grownUp('o@example.com'));
    const p = await call('POST', '/api/signup', grownUp('p@example.com', { invite: (await call('POST', '/api/invites', {}, owner.token)).code }));
    assert.equal(p.account.role, 'player');
    assert.equal((await call('POST', `/api/accounts/${p.account.id}/role`, { role: 'creator' }, owner.token)).role, 'creator');
    assert.equal((await call('POST', `/api/accounts/${owner.account.id}/role`, { role: 'player' }, owner.token)).error, 'self');
    assert.equal((await call('POST', `/api/accounts/${p.account.id}/role`, { role: 'owner' }, owner.token)).error, 'bad_role');
    assert.equal((await call('GET', '/api/accounts', null, p.token)).status, 403);
    assert.equal((await call('GET', '/api/accounts', null, owner.token)).accounts.length, 2);
  } finally { await s.close(); }
});

test('the data survives a restart', async () => {
  const { s, dataDir, call } = await fresh();
  await call('POST', '/api/signup', grownUp('a@example.com'));
  await s.close();
  const again = await start({ dataDir, port: 0, discoveryPort: false });
  try {
    const r = await fetch(`http://127.0.0.1:${again.port}/api/signin`, { method: 'POST', body: JSON.stringify({ email: 'a@example.com', password: 'correct horse' }) });
    assert.equal(r.status, 200);
  } finally { await again.close(); }
});

test('an app on the Wi-Fi asking "orlis?" is told where the server is', async () => {
  const { s } = await fresh();
  const sock = createSocket('udp4');
  try {
    const reply = await new Promise((ok, no) => {
      const t = setTimeout(() => no(new Error('no answer')), 2000);
      sock.on('message', (m) => { clearTimeout(t); ok(JSON.parse(m.toString())); });
      sock.bind(0, () => {
        const d = s.discovery.address().port;
        sock.send(Buffer.from(HELLO), d, '127.0.0.1');
      });
    });
    assert.equal(reply.app, 'orlis');
    assert.equal(reply.name, 'Test Orlis');
    assert.equal(reply.port, s.port, 'and the port its web side is on');
  } finally { sock.close(); await s.close(); }
});

test('nonsense is turned away politely', async () => {
  const { s, call } = await fresh();
  try {
    assert.equal((await call('GET', '/api/nothing')).status, 404);
    const r = await fetch(`http://127.0.0.1:${s.port}/api/signin`, { method: 'POST', body: '{not json' });
    assert.equal(r.status, 400);
    const big = await fetch(`http://127.0.0.1:${s.port}/api/signin`, { method: 'POST', body: 'x'.repeat(70 * 1024) }).catch(() => ({ status: 413 }));
    assert.equal(big.status, 413);
    const pre = await fetch(`http://127.0.0.1:${s.port}/api/me`, { method: 'OPTIONS' });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), '*');
  } finally { await s.close(); }
});

test('families: a new family is its own; a second parent shares the kids', async () => {
  const { s, call } = await fresh();
  try {
    const me = await call('POST', '/api/signup', grownUp('me@example.com', { name: 'Deep', family: 'The Patels' }));
    assert.equal(me.household.name, 'The Patels');
    await call('POST', '/api/profiles', { name: 'Ellie', avatar: 'star' }, me.token);
    /* a second parent, into this family */
    const join = await call('POST', '/api/invites', {}, me.token);
    const partner = await call('POST', '/api/signup', grownUp('partner@example.com', { name: 'Sam', invite: join.code }));
    assert.equal(partner.household.id, me.household.id);
    assert.deepEqual(partner.profiles.map(p => p.name), ['Deep', 'Ellie', 'Sam'], 'the same kids, from either parent');
    const ellie = partner.profiles.find(p => p.name === 'Ellie');
    assert.equal((await call('PATCH', `/api/profiles/${ellie.id}`, { avatar: 'owl' }, partner.token)).avatar, 'owl');
    const deep = partner.profiles.find(p => p.name === 'Deep');
    assert.equal((await call('DELETE', `/api/profiles/${deep.id}`, null, partner.token)).error, 'last', "each grown-up keeps their own profile");
    /* a friend's family: separate */
    const fresh2 = await call('POST', '/api/invites', { household: 'new' }, me.token);
    const friend = await call('POST', '/api/signup', grownUp('friend@example.com', { name: 'Max', invite: fresh2.code }));
    assert.notEqual(friend.household.id, me.household.id);
    assert.equal(friend.household.name, "Max's family");
    assert.deepEqual(friend.profiles.map(p => p.name), ['Max'], "none of the Patels' kids");
    assert.equal((await call('PATCH', `/api/profiles/${ellie.id}`, { avatar: 'cat' }, friend.token)).status, 404);
    assert.equal((await call('PATCH', '/api/household', { name: 'The Maxes' }, friend.token)).name, 'The Maxes');
    assert.equal((await call('GET', '/api/me', null, me.token)).household.name, 'The Patels', 'each names only their own');
    assert.deepEqual((await call('GET', '/api/household', null, partner.token)).accounts.map(x => x.email), ['me@example.com', 'partner@example.com']);
    assert.deepEqual((await call('GET', '/api/household', null, friend.token)).accounts.map(x => x.email), ['friend@example.com']);
    /* the owner sees every family, but not other families' kids by name */
    const all = await call('GET', '/api/households', null, me.token);
    assert.deepEqual(all.households.map(h => [h.name, h.accounts.length, h.profiles]), [['The Patels', 2, 3], ['The Maxes', 1, 1]]);
    assert.ok(!JSON.stringify(all).includes('Ellie'));
    assert.equal((await call('GET', '/api/households', null, friend.token)).status, 403);
    /* invites: a parent sees their own; the owner sees all */
    const mine = await call('POST', '/api/invites', {}, friend.token);
    assert.deepEqual((await call('GET', '/api/invites', null, friend.token)).invites.map(i => i.code), [mine.code]);
    assert.ok((await call('GET', '/api/invites', null, me.token)).invites.length >= 3);
  } finally { await s.close(); }
});

test("an older server's data moves into families: each account its own, named after its grown-up", async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const { openDb, STEPS } = await import('../src/db.js');
  const { mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const file = join(mkdtempSync(join(tmpdir(), 'orlis-old-')), 'orlis.db');
  const old = new DatabaseSync(file);
  old.exec(STEPS[0]);
  old.exec('CREATE TABLE schema_version (version INTEGER NOT NULL); INSERT INTO schema_version VALUES (1);');
  old.exec(`INSERT INTO accounts VALUES ('a1', 'deep@example.com', 'x', 'owner', '2026-01-01'), ('a2', 'max@example.com', 'x', 'player', '2026-01-02');
    INSERT INTO profiles VALUES ('p1', 'a1', 'Deep', 'cube', '2026-01-01'), ('p2', 'a1', 'Ellie', 'star', '2026-01-03'), ('p3', 'a2', 'Max', 'dog', '2026-01-02');`);
  old.close();
  const db = openDb(file);
  const rows = db.prepare('SELECT a.email, h.name FROM accounts a JOIN households h ON h.id = a.household_id ORDER BY a.email').all().map(r => [r.email, r.name]);
  assert.deepEqual(rows, [['deep@example.com', "Deep's family"], ['max@example.com', "Max's family"]]);
  assert.equal(db.prepare('SELECT version FROM schema_version').get().version, STEPS.length);
  db.close();
});

test("a profile's avatar: its look saved, checked, and sent with the profiles", async () => {
  const { s, call } = await fresh();
  try {
    const me = await call('POST', '/api/signup', grownUp('a@example.com'));
    const LOOK = { skin: '#f3c393', hair: 'ponytail', hairColor: '#5a3825', eyes: 'sparkle', mouth: 'grin', color: '#ff5d8f', outfit: 'stars', extra: 'bow' };
    const kid = await call('POST', '/api/profiles', { name: 'Ellie', avatar: 'star', look: LOOK }, me.token);
    assert.deepEqual(kid.look, LOOK);
    assert.equal((await call('PATCH', `/api/profiles/${kid.id}`, { look: { ...LOOK, hair: 'mohawk' } }, me.token)).error, 'bad_look', 'only the choices');
    assert.equal((await call('PATCH', `/api/profiles/${kid.id}`, { look: { ...LOOK, color: 'url(x)' } }, me.token)).error, 'bad_look');
    const tinted = await call('PATCH', `/api/profiles/${kid.id}`, { look: { ...LOOK, color: '#123abc', sneaky: 'x' } }, me.token);
    assert.equal(tinted.look.color, '#123abc', 'any colour code'); assert.equal(tinted.look.sneaky, undefined, 'nothing else kept');
    const all = (await call('GET', '/api/me', null, me.token)).profiles;
    assert.equal(all.find(p => p.id === kid.id).look.hair, 'ponytail');
    assert.equal(all.find(p => p.id !== kid.id).look, null, 'no avatar made yet');
    /* the one character (0042): names, never raw colours */
    const NEW = { colour: 'pink', face: { eyes: 'star', mouth: 'grin' }, top: 'cap', outfit: 'overalls', outfitColour: 'ui.gold', extra: 'glasses' };
    assert.deepEqual((await call('PATCH', `/api/profiles/${kid.id}`, { look: NEW }, me.token)).look, NEW);
    assert.equal((await call('PATCH', `/api/profiles/${kid.id}`, { look: { ...NEW, colour: '#ff5d8f' } }, me.token)).error, 'bad_look', 'a favourite by name, not a code');
    assert.equal((await call('PATCH', `/api/profiles/${kid.id}`, { look: { ...NEW, outfitColour: '#ffffff' } }, me.token)).error, 'bad_look');
    assert.equal((await call('PATCH', `/api/profiles/${kid.id}`, { look: { ...NEW, face: { eyes: 'dots' } } }, me.token)).error, 'bad_look');
    /* the app's choices and the server's are the same */
    const app = await import('../../app/src/toolbox/avatar-art.js');
    const { PARTS } = await import('../src/looks.js');
    assert.deepEqual(app.PARTS, PARTS);
  } finally { await s.close(); }
});

test("a child's colour is one of five (0108): the profile's look.colour takes blue, green, yellow, pink and purple, and nothing else; it is kept, sent, and changes nothing else about the profile", async () => {
  const { s, call } = await fresh();
  try {
    const me = await call('POST', '/api/signup', grownUp('colour@example.com'));
    const kid = await call('POST', '/api/profiles', { name: 'Ellie', avatar: 'star' }, me.token);
    const NEW = { colour: 'sky', face: { eyes: 'star', mouth: 'grin' }, top: 'cap', outfit: 'overalls', outfitColour: 'ui.gold', extra: 'glasses' };
    for (const colour of ['sky', 'green', 'yellow', 'pink', 'purple']){
      const r = await call('PATCH', `/api/profiles/${kid.id}`, { look: { ...NEW, colour } }, me.token);
      assert.equal(r.look.colour, colour, colour + ' is a colour a child can pick');
    }
    for (const colour of ['red', 'orange', 'teal', 'brown', '', 7, '#a855f7', null]){
      const r = await call('PATCH', `/api/profiles/${kid.id}`, { look: { ...NEW, colour } }, me.token);
      assert.equal(r.error, 'bad_look', String(colour) + ' is not one of the five');
    }
    assert.equal((await call('POST', '/api/profiles', { name: 'Max', avatar: 'dog', look: { ...NEW, colour: 'red' } }, me.token)).error, 'bad_look', 'nor on a new profile');
    const mine = (await call('GET', '/api/me', null, me.token)).profiles.find(p => p.id === kid.id);
    assert.equal(mine.look.colour, 'purple', 'the last good pick is what is stored and sent');
    /* picking a colour touches nothing else: what the child wears (0107) stays */
    const ok = await call('PATCH', `/api/profiles/${kid.id}`, { wear: {} }, me.token);
    assert.deepEqual(ok.wear, {}); assert.equal(ok.look.colour, 'purple', 'a wear-only change leaves the colour');
    /* the app's five and the server's are the same list */
    const { PLAYER_FAVS } = await import('../../app/src/tracking/pose-shared.js');
    const { PARTS } = await import('../src/looks.js');
    assert.deepEqual(PARTS.colour, PLAYER_FAVS);
  } finally { await s.close(); }
});

test('migration 20 (0108): a colour saved before the five (orange, teal, red) becomes the nearest of them; the five, a profile with no look and an old-style look are left alone', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const { openDb, STEPS } = await import('../src/db.js');
  const { mkdtempSync: tmp } = await import('node:fs');
  const file = join(tmp(join(tmpdir(), 'orlis-old20-')), 'orlis.db');
  const first = openDb(file); first.close();
  const db = new DatabaseSync(file);
  db.exec("ALTER TABLE households DROP COLUMN play_secs; ALTER TABLE households DROP COLUMN create_open; ALTER TABLE submissions DROP COLUMN made; ALTER TABLE households DROP COLUMN share_games; ALTER TABLE households DROP COLUMN share_blocked; UPDATE schema_version SET version = 19");
  const ins = (id, look) => db.prepare("INSERT INTO profiles (id, account_id, name, avatar, look, created_at) VALUES (?, 'a-old', ?, 'cube', ?, '2026-01-01')").run(id, id, look);
  db.exec("INSERT INTO households (id, name, created_at) VALUES ('h-old', 'Old', '2026-01-01'); INSERT INTO accounts (id, email, password_hash, role, created_at, household_id) VALUES ('a-old', 'old@example.com', 'x', 'owner', '2026-01-01', 'h-old')");
  const FACE = { face: { eyes: 'dot', mouth: 'smile' }, top: 'none' };
  ins('orange', JSON.stringify({ colour: 'orange', ...FACE })); ins('teal', JSON.stringify({ colour: 'teal', ...FACE })); ins('red', JSON.stringify({ colour: 'red', ...FACE }));
  ins('purple', JSON.stringify({ colour: 'purple', ...FACE })); ins('sky', JSON.stringify({ colour: 'sky', ...FACE })); ins('none', null);
  ins('oldstyle', JSON.stringify({ color: '#14b8a6', eyes: 'dots' })); ins('junk', 'not json');
  db.close();
  const after = openDb(file);
  assert.equal(after.prepare('SELECT version FROM schema_version').get().version, STEPS.length);
  const colour = (id) => { const r = after.prepare('SELECT look FROM profiles WHERE id = ?').get(id).look; try { return JSON.parse(r).colour; } catch { return r; } };
  assert.equal(colour('orange'), 'pink'); assert.equal(colour('teal'), 'green'); assert.equal(colour('red'), 'pink');
  assert.equal(colour('purple'), 'purple'); assert.equal(colour('sky'), 'sky');
  assert.equal(after.prepare("SELECT look FROM profiles WHERE id = 'none'").get().look, null);
  assert.equal(JSON.parse(after.prepare("SELECT look FROM profiles WHERE id = 'orange'").get().look).face.eyes, 'dot', 'the rest of the look is untouched');
  assert.equal(JSON.parse(after.prepare("SELECT look FROM profiles WHERE id = 'oldstyle'").get().look).color, '#14b8a6', 'an old-style look is carried over by the app, as before');
  assert.equal(after.prepare("SELECT look FROM profiles WHERE id = 'junk'").get().look, 'not json');
  after.close();
});

test('Tailscale addresses are told apart from everything else', async () => {
  const { isTailscale } = await import('../src/http.js');
  for (const ip of ['100.64.0.1', '100.101.102.103', '100.127.255.254', '::ffff:100.88.1.2', 'fd7a:115c:a1e0::1234']) assert.equal(isTailscale(ip), true, ip);
  for (const ip of ['100.63.0.1', '100.128.0.1', '192.168.1.20', '10.0.0.5', '127.0.0.1', '::1', 'fd00::1', undefined]) assert.equal(isTailscale(ip), false, String(ip));
});

test('over Tailscale, joining needs no invite: they become a creator, in a family of their own, and it\'s in the history', async () => {
  let away = false;
  const { s, call } = await fresh({ tailscaleJoin: () => away });
  try {
    const owner = await call('POST', '/api/signup', grownUp('owner@example.com'));
    /* on the Wi-Fi: still an invite */
    assert.equal((await call('GET', '/api/hello')).invite, true);
    assert.equal((await call('POST', '/api/signup', grownUp('wifi@example.com'))).error, 'bad_invite');
    /* from away, over Tailscale */
    away = true;
    assert.equal((await call('GET', '/api/hello')).invite, false, 'the app is told no code is needed');
    const bro = await call('POST', '/api/signup', grownUp('bro@example.com', { family: 'The Brothers' }));
    assert.equal(bro.status, 201);
    assert.equal(bro.account.role, 'creator');
    assert.notEqual(bro.household.id, owner.household.id);
    away = false;
    const { history } = await import('../src/history.js');
    const joined = history(s.db).list().find(e => e.what === 'joined');
    assert.equal(joined && joined.who, 'bro@example.com');
  } finally { await s.close(); }
});

test('Cubo\'s levels (0243): real play adds up for the whole family, a grown-up can open all of Create, and an older family starts with what it has played', async () => {
  const { s, dataDir, call } = await fresh();
  const me = await call('POST', '/api/signup', grownUp('me@example.com'));
  try {
    assert.equal(me.household.playSecs, 0); assert.equal(me.household.createOpen, false);
    assert.equal((await call('POST', '/api/playtime', { secs: 90 }, me.token)).playSecs, 90);
    assert.equal((await call('POST', '/api/playtime', { secs: 30.4 }, me.token)).playSecs, 120);
    for (const secs of [0, -5, 1e9, 'x', null]) assert.equal((await call('POST', '/api/playtime', { secs }, me.token)).error, 'bad_secs');
    assert.equal((await call('POST', '/api/playtime', { secs: 90 })).status, 401);
    const open = await call('PATCH', '/api/household', { createOpen: true }, me.token);
    assert.equal(open.createOpen, true); assert.equal(open.name, me.household.name, 'the name stays'); assert.equal(open.playSecs, 120);
    assert.equal((await call('PATCH', '/api/household', {}, me.token)).error, 'bad_name');
    assert.equal((await call('GET', '/api/me', null, me.token)).household.createOpen, true);
    await call('POST', '/api/plays', { gameId: 'pop-party', secs: 75 }, me.token);
  } finally { await s.close(); }
  const { openDb } = await import('../src/db.js');
  const db = openDb(join(dataDir, 'orlis.db'));
  db.exec('ALTER TABLE households DROP COLUMN play_secs; ALTER TABLE households DROP COLUMN create_open; ALTER TABLE submissions DROP COLUMN made; ALTER TABLE households DROP COLUMN share_games; ALTER TABLE households DROP COLUMN share_blocked; UPDATE schema_version SET version = 24'); db.close();
  const after = openDb(join(dataDir, 'orlis.db'));
  assert.equal(after.prepare('SELECT play_secs AS n FROM households WHERE id = ?').get(me.household.id).n, 75); after.close();
});
