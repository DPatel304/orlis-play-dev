/* Decision 0090: only games made in this family's Create, approved into the Store, or built in are listed or played. Everything else
   from outside is refused. These tests are each one closed door. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/app.js';
import { writeOrlis, readOrlis, manifestOf } from '../src/orlis-file.js';
import { stamped } from './helpers/stamp.mjs';
import { build, defaultPicks } from '../../app/src/create/recipe.js';

const ICON = { cols: ['#6366f1', '#c084fc'], glyph: '<circle cx="50" cy="50" r="30" fill="#fff"/>' };
const game = (id, { version = '1.0', code = 'postMessage({ t: "ready" });', name = 'Bird Hoops' } = {}) =>
  writeOrlis({ 'manifest.json': JSON.stringify({ format: 1, kit: 2, id, name, version, blurb: 'Flap to fly', players: [1, 4], icon: ICON }), 'game.js': code });
const starter = { name: 'pop-party.orlis', data: writeOrlis({ 'manifest.json': JSON.stringify({ format: 1, kit: 2, id: 'pop-party', name: 'Pop Party', version: '1.1', by: 'Orlis Play', blurb: 'x' }), 'game.js': 'x' }) };

async function server(dataDir = mkdtempSync(join(tmpdir(), 'orlis-prov-'))){
  const s = await start({ everyoneCreates: false, dataDir, port: 0, discoveryPort: false, starters: [starter] });
  const base = `http://127.0.0.1:${s.port}`;
  const call = async (method, path, body, token, extra = {}) => {
    const file = Buffer.isBuffer(body);
    const r = await fetch(base + path, { method, headers: { 'Content-Type': file ? 'application/octet-stream' : 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extra }, body: file ? body : body ? JSON.stringify(body) : undefined });
    const type = r.headers.get('content-type') || '';
    return type.includes('json') ? { status: r.status, ...(await r.json()) } : { status: r.status, bytes: Buffer.from(await r.arrayBuffer()) };
  };
  const owner = await call('POST', '/api/signup', { email: 'deep@example.com', password: 'correct horse', name: 'Deep', adult: true, family: 'The Patels' });
  const inv = await call('POST', '/api/invites', { household: 'new', role: 'creator' }, owner.token);
  const friend = await call('POST', '/api/signup', { email: 'max@example.com', password: 'correct horse', name: 'Max', adult: true, invite: inv.code });
  const inv2 = await call('POST', '/api/invites', { household: 'new', role: 'creator' }, owner.token);
  const other = await call('POST', '/api/signup', { email: 'ann@example.com', password: 'correct horse', name: 'Ann', adult: true, invite: inv2.code });
  return { s, dataDir, call, owner: owner.token, friend: friend.token, other: other.token, kid: friend.profiles[0].id };
}

test('a game file that was not made in Create is refused on every upload route: no stamp, a made-up stamp, another family\'s, another game\'s', async () => {
  const { s, call, owner, friend, other } = await server();
  try {
    for (const path of ['/api/drafts', '/api/submissions']){
      const no = async (bytes, tok = friend) => call('POST', path, bytes, tok);
      /* an emailed .orlis: no stamp at all */
      const plain = await no(game('bird-hoops'));
      assert.equal(plain.status, 403); assert.equal(plain.error, 'not_made_here');
      /* a made-up stamp */
      const forged = writeOrlis({ 'manifest.json': JSON.stringify({ format: 1, kit: 2, id: 'bird-hoops', name: 'Bird Hoops', version: '1.0', blurb: 'x', made: { id: 'abc', stamp: 'f'.repeat(40) } }), 'game.js': 'postMessage({ t: "ready" });' });
      assert.equal((await no(forged)).status, 403);
      /* a real stamp, but another family's (a game made on someone else's server or account, copied over) */
      const theirs = await stamped(call, other, game('bird-hoops'));
      assert.equal((await no(theirs)).status, 403, 'another family\'s stamp');
      
      /* a real stamp of mine, for another game's id: the stamp is for one game */
      const mine = await stamped(call, friend, game('star-hop'));
      const p = readOrlis(mine), m = JSON.parse(p['manifest.json'].toString());
      const swapped = writeOrlis({ ...p, 'manifest.json': JSON.stringify({ ...m, id: 'star-hop-2' }) });
      assert.equal((await no(swapped)).status, 403, 'a stamp does not carry over to another game id');
      /* the owner is not exempt */
      assert.equal((await no(game('owner-game'), owner)).status, 403);
    }
    assert.equal((await call('GET', '/api/drafts', null, friend)).drafts.length, 0, 'nothing kept');
    assert.equal((await call('GET', '/api/submissions', null, friend)).submissions.length, 0, 'nothing kept');
    /* and a made one goes through, for its own family */
    const good = await stamped(call, friend, game('bird-hoops'));
    assert.equal((await call('POST', '/api/drafts', good, friend)).status, 201);
    assert.equal((await call('POST', '/api/submissions', good, friend)).status, 201);
  } finally { await s.close(); }
});

test('a game made on another server (another secret) is refused here, even for the same family and game id', async () => {
  const a = await server(), b = await server();
  try {
    const madeThere = await stamped(a.call, a.friend, game('bird-hoops'));
    assert.equal((await b.call('POST', '/api/drafts', madeThere, b.friend)).status, 403);
    assert.equal((await b.call('POST', '/api/submissions', madeThere, b.owner)).status, 403);
  } finally { await a.s.close(); await b.s.close(); }
});

test('the stamp survives a restart of the same server (its secret is kept in its database)', async () => {
  const one = await server();
  const dataDir = one.dataDir;
  const good = await stamped(one.call, one.friend, game('bird-hoops'));
  const stamp = JSON.parse(readOrlis(good)['manifest.json'].toString()).made;
  await one.s.close();
  const again = await start({ everyoneCreates: false, dataDir, port: 0, discoveryPort: false, starters: [starter] });
  try {
    const base = `http://127.0.0.1:${again.port}`;
    const si = await fetch(base + '/api/signin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'max@example.com', password: 'correct horse', device: 'x' }) }).then(r => r.json());
    const r = await fetch(base + '/api/making/verify', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${si.token}` }, body: JSON.stringify({ items: [{ id: stamp.id, gameId: 'bird-hoops', stamp: stamp.stamp }, { id: stamp.id, gameId: 'other-game', stamp: stamp.stamp }, { id: stamp.id, gameId: 'bird-hoops', stamp: 'x'.repeat(40) }] }) }).then(r => r.json());
    assert.deepEqual(r.ok, [stamp.id], 'only the real one, for its own game');
    const up = await fetch(base + '/api/drafts', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${si.token}` }, body: good });
    assert.equal(up.status, 201);
  } finally { await again.close(); }
});

test('a file dropped into the server\'s Store folder by hand is not in the Store, and cannot be downloaded', async () => {
  const { s, call, owner, friend, dataDir } = await server();
  try {
    writeFileSync(join(s.store.dir, 'emailed.orlis'), game('emailed', { name: 'Emailed' }));
    assert.deepEqual((await call('GET', '/api/store', null, owner)).games.map(g => g.id), ['pop-party'], 'the owner does not see it');
    assert.equal((await call('GET', '/api/store/emailed/file', null, owner)).status, 404);
    assert.equal((await call('GET', '/api/store/emailed/file', null, friend)).status, 404);
    /* even one copied from a real Store (sealed by another server) is not this server's */
    const other = await server();
    try {
      const theirs = readFileSync(join(other.s.store.dir, 'pop-party.orlis'));
      writeFileSync(join(s.store.dir, 'pop-party-2.orlis'), theirs);
      const g = (await s.store.games()).filter(x => x.id === 'pop-party');
      assert.equal(g.length, 1, 'still just the one this server put there');
      assert.equal(g[0].file, 'games/pop-party.orlis');
    } finally { await other.s.close(); }
    assert.ok(existsSync(join(dataDir, 'games')));
  } finally { await s.close(); }
});

test('a file dropped into a family\'s drafts folder, or the submissions folder, by hand is not a draft and not waiting', async () => {
  const { s, call, owner, friend, dataDir } = await server();
  try {
    /* a real draft first, so the family's folder exists and we know its name */
    const good = await stamped(call, friend, game('bird-hoops'));
    assert.equal((await call('POST', '/api/drafts', good, friend)).status, 201);
    const family = (await call('GET', '/api/household', null, friend)).household.id;
    const dir = join(dataDir, 'drafts', family);
    assert.ok(existsSync(dir), 'the family\'s drafts folder');
    writeFileSync(join(dir, 'sneaky.orlis'), game('sneaky', { name: 'Sneaky' }));
    writeFileSync(join(dir, 'bird-hoops-copy.orlis'), good);        /* (a stamped file put there by hand carries no seal either) */
    assert.deepEqual((await call('GET', '/api/drafts', null, friend)).drafts.map(d => d.id), ['bird-hoops']);
    assert.equal((await call('GET', '/api/drafts/sneaky/file', null, friend)).status, 404);
    assert.equal((await call('POST', '/api/drafts/sneaky/publish', null, friend)).status, 404);
    assert.equal((await call('GET', '/api/drafts/wait?since=0&ms=50', null, friend)).drafts.length >= 0, true);
    /* the submissions folder: a file there with no row is not waiting */
    mkdirSync(join(dataDir, 'submissions'), { recursive: true });
    writeFileSync(join(dataDir, 'submissions', 'abc.orlis'), game('sneaky', { name: 'Sneaky' }));
    const waiting = await call('GET', '/api/submissions?all=1', null, owner);
    assert.deepEqual(waiting.submissions, []);
    assert.equal((await call('POST', '/api/submissions/abc/approve', null, owner)).status, 404);
  } finally { await s.close(); }
});

test('the owner\'s laptop job route takes a game only for a job it took from the queue', async () => {
  const { s, call } = await server();
  try {
    const manage = { 'X-Orlis-Manage': s.manageKey };
    assert.equal((await call('POST', '/api/jobs/nothing/done', game('bird-hoops'), null, manage)).status, 404, 'no such job');
    assert.ok([401, 403].includes((await call('POST', '/api/jobs/nothing/done', game('bird-hoops'), null)).status), 'not the owner\'s laptop');
  } finally { await s.close(); }
});

test('a game made from stamped files goes the whole way: draft, publish, Store - sealed, with no stamp left in it', async () => {
  const { s, call, owner, friend, other } = await server();
  try {
    const good = await stamped(call, friend, game('bird-hoops'));
    assert.equal((await call('POST', '/api/drafts', good, friend)).status, 201);
    assert.equal((await call('POST', '/api/drafts/bird-hoops/publish', null, friend)).status, 200);
    const list = (await call('GET', '/api/store', null, friend)).games;
    assert.ok(list.some(g => g.id === 'bird-hoops'));
    const file = await call('GET', '/api/store/bird-hoops/file', null, friend);
    assert.equal(file.status, 200);
    const parts = readOrlis(file.bytes);
    assert.ok(parts['seal.json'], 'sealed by this server');
    assert.equal(JSON.parse(parts['manifest.json'].toString()).made, undefined, 'the stamp is not passed on');
    assert.equal(manifestOf(parts).id, 'bird-hoops');
    /* the owner's approval path: a sent game, approved, is sealed the same */
    const sent = await stamped(call, other, game('star-hop', { name: 'Star Hop' }));
    const sub = await call('POST', '/api/submissions', sent, other);
    assert.equal(sub.status, 201);
    assert.equal((await call('POST', `/api/submissions/${sub.id}/tried`, { secs: 30 }, owner)).ok, true);
    assert.equal((await call('POST', `/api/submissions/${sub.id}/approve`, null, owner)).ok, true);
    assert.ok(readOrlis((await call('GET', '/api/store/star-hop/file', null, owner)).bytes)['seal.json']);
  } finally { await s.close(); }
});

test('starting a game in Create: one stamp per family and game id, for creators only, recorded on the server', async () => {
  const { s, call, owner, friend } = await server();
  try {
    const inv = await call('POST', '/api/invites', { household: 'new', role: 'player' }, owner);
    const player = await call('POST', '/api/signup', { email: 'pat@example.com', password: 'correct horse', name: 'Pat', adult: true, invite: inv.code });
    assert.equal((await call('POST', '/api/making/start', { gameId: 'bird-hoops' }, player.token)).status, 403, 'players do not make games');
    assert.equal((await call('POST', '/api/making/start', { gameId: 'Bad Id!' }, friend)).status, 400);
    const a = await call('POST', '/api/making/start', { gameId: 'bird-hoops', name: 'Bird Hoops' }, friend);
    const b = await call('POST', '/api/making/start', { gameId: 'bird-hoops' }, friend);
    assert.equal(a.status, 201);
    assert.deepEqual([b.id, b.stamp], [a.id, a.stamp], 'the same game gets the same stamp back');
    assert.equal(a.server, s.info.id);
    const c = await call('POST', '/api/making/start', { gameId: 'bird-hoops' }, owner);
    assert.notEqual(c.stamp, a.stamp, 'another family, another stamp');
    assert.ok(s.db.prepare('SELECT 1 FROM makings WHERE id = ?').get(a.id), 'recorded');
    /* the app asks which of its folders' stamps are good; another family's answer is no */
    const mine = [{ id: a.id, gameId: 'bird-hoops', stamp: a.stamp }];
    assert.deepEqual((await call('POST', '/api/making/verify', { items: mine }, friend)).ok, [a.id]);
    assert.deepEqual((await call('POST', '/api/making/verify', { items: mine }, owner)).ok, []);
  } finally { await s.close(); }
});

test('a game made from pictures carries its server\'s stamp, so the app can tell this family\'s from a pasted one', async () => {
  const { call, friend, owner, s, kid } = await server();
  try {
    const picks = defaultPicks();
    const body = { name: 'Apple Catch', picks, desc: build(picks), makerId: kid };
    const made = await call('POST', '/api/creations', body, friend);
    assert.equal(made.status, 201);
    assert.equal(made.server, s.info.id);
    assert.match(made.stamp, /^[0-9a-f]{40}$/);
    const list = await call('GET', '/api/creations', null, friend);
    assert.equal(list.creations[0].stamp, made.stamp);
    assert.deepEqual((await call('GET', '/api/creations', null, owner)).creations, []);
  } finally { await s.close(); }
});

test('a restore from a backup brings the secret back with the database: the Store games and the stamps still work', async () => {
  const one = await server();
  const good = await stamped(one.call, one.friend, game('bird-hoops'));
  const b = one.s.backups.make('manual', one.s.db);
  await one.s.close();
  one.s.backups.requestRestore(b.id);
  const again = await start({ everyoneCreates: false, dataDir: one.dataDir, port: 0, discoveryPort: false, starters: [starter] });
  try {
    assert.equal(again.restored.id, b.id);
    assert.deepEqual((await again.store.games()).map(g => g.id), ['pop-party'], 'the Store is as it was, not refused as unsealed');
    const base = `http://127.0.0.1:${again.port}`;
    const si = await fetch(base + '/api/signin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'max@example.com', password: 'correct horse', device: 'x' }) }).then(r => r.json());
    const up = await fetch(base + '/api/drafts', { method: 'POST', headers: { 'Content-Type': 'application/octet-stream', Authorization: `Bearer ${si.token}` }, body: good });
    assert.equal(up.status, 201, 'a stamp from before the restore is still this server\'s');
  } finally { await again.close(); }
});
