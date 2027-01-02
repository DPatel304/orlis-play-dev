/* The games feed (games-feed.js; the owner, 2026-12-17: a game added or updated arrives through Home with no app update): the server takes
   Orlis Play's games from a signed list, only when the list is signed with the key and each file matches it; a newer version replaces the
   older; one the owner takes out stays out until a newer one comes; and a TV waiting on the Store hears at once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createHash, sign, randomBytes } from 'node:crypto';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/app.js';
import { writeOrlis, sha256 } from '../src/orlis-file.js';
import { genuine } from '../src/update.js';

function keypair(){
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(12), id = randomBytes(8);
  const pub = Buffer.from(`untrusted comment: test key\n${Buffer.concat([Buffer.from('Ed'), id, raw]).toString('base64')}\n`).toString('base64');
  const signFile = (file) => {
    const s = sign(null, createHash('blake2b512').update(file).digest(), privateKey), trusted = 'timestamp:1\tfile:games.json';
    const g = sign(null, Buffer.concat([s, Buffer.from(trusted)]), privateKey);
    return Buffer.from(`untrusted comment: sig\n${Buffer.concat([Buffer.from('ED'), id, s]).toString('base64')}\ntrusted comment: ${trusted}\n${g.toString('base64')}\n`).toString('base64');
  };
  return { pub, signFile };
}
const game = (id, version, name = 'Bop the Bears') => writeOrlis({
  'manifest.json': JSON.stringify({ format: 1, kit: 3, id, name, version, by: 'Orlis Play' }),
  'game.js': `self.__orlisKit.run({ id: '${id}', name: '${name}', create(){ return {}; } });`
});
/* a pretend GitHub release: files by name */
function release(key, games, { signWith = key, bend = null } = {}){
  const files = new Map();
  const list = { at: 'now', games: games.map(([id, v, name]) => { const f = game(id, v, name), file = `${id}-${v}.orlis`; files.set(file, bend === file ? Buffer.concat([f, Buffer.from('x')]) : f); return { id, name: name || id, version: v, file, sha256: sha256(f), bytes: f.length }; }) };
  const json = Buffer.from(JSON.stringify(list));
  files.set('games.json', json); files.set('games.json.sig', Buffer.from(signWith.signFile(json)));
  return async (url) => { const name = decodeURIComponent(url.split('/').pop()); const b = files.get(name); return b ? new Response(b) : new Response('no', { status: 404 }); };
}
async function server(feedOpts){
  const s = await start({ dataDir: mkdtempSync(join(tmpdir(), 'orlis-feed-')), port: 0, discoveryPort: false, tailscaleJoin: () => true, gamesFeed: feedOpts ? { every: 1e9, ...feedOpts } : false });
  const base = `http://127.0.0.1:${s.port}`;
  const call = async (method, path, token) => (await fetch(base + path, { method, headers: token ? { Authorization: `Bearer ${token}` } : {} })).json();
  const me = await (await fetch(base + '/api/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'p@example.com', password: 'correct horse', name: 'Sam', adult: true }) })).json();
  return { s, call, token: me.token };
}

test('a signed feed puts its games in the Store, marked to arrive by themselves; a newer version replaces the older', async () => {
  const key = keypair();
  let fetchImpl = release(key, [['bop-the-bears', '261217.1850']]);
  const feed = { pub: key.pub, fetchImpl: (u) => fetchImpl(u), log: () => {} };
  const { s, call, token } = await server(feed);
  try {
    const { gamesFeed } = await import('../src/games-feed.js');
    const f = gamesFeed({ shop: s.store, ...feed });
    assert.deepEqual(await f.look(), ['bop-the-bears']);
    let list = await call('GET', '/api/store', token);
    const g = list.games.find(x => x.id === 'bop-the-bears');
    assert.ok(g && g.auto, 'in the Store, to arrive by itself'); assert.equal(g.version, '261217.1850');
    const asked = [], real = fetchImpl; fetchImpl = (u) => { asked.push(u.split('/').pop()); return real(u); };
    assert.deepEqual(await f.look(), [], 'the same version is not taken twice'); assert.deepEqual(asked, ['games.json.sig'], 'and the list is not fetched again');
    fetchImpl = release(key, [['bop-the-bears', '261217.1900']]);
    assert.deepEqual(await f.look(), ['bop-the-bears']);
    list = await call('GET', '/api/store', token);
    assert.equal(list.games.filter(x => x.id === 'bop-the-bears').length, 1);
    assert.equal(list.games.find(x => x.id === 'bop-the-bears').version, '261217.1900');
  } finally { await s.close(); }
});

test('the songs, pictures and models the games use: each taken once, checked, passed to the owner\'s family only, and gone when no longer listed (0304)', async () => {
  const key = keypair(), { s, call, token } = await server(); let asked = [];
  const song = Buffer.from('a song'), moon = Buffer.from('a moon');
  const put = (files, bytes = files) => async (url) => { const name = url.split('/').pop(), json = Buffer.from(JSON.stringify({ games: [], files: Object.fromEntries(files.map((b, i) => ['picture/' + i, { sha256: sha256(b), bytes: b.length }])) })); asked.push(name);
    const at = files.findIndex(b => sha256(b) + '.bin' === name); return new Response(name === 'games.json' ? json : name === 'games.json.sig' ? key.signFile(json) : bytes[at]); };
  const got = async (b, t) => { const r = await fetch(`http://127.0.0.1:${s.port}/api/game-files/${sha256(b)}`, { headers: { Authorization: `Bearer ${t}` } }); return r.ok ? await r.text() : r.status; };
  try {
    const { gamesFeed } = await import('../src/games-feed.js');
    const look = (fetchImpl) => { asked = []; return gamesFeed({ shop: s.store, pub: key.pub, log: () => {}, fetchImpl }).look(); };
    await look(put([song, moon], [song, Buffer.from('bent')])); assert.equal((await call('GET', '/api/own-games', token)).list, null, 'a file that does not match: the list waits'); 
    await look(put([song, moon])); assert.deepEqual(asked.filter(n => /bin$/.test(n)), [sha256(moon) + '.bin'], 'only the one not here');
    assert.equal(await got(song, token), 'a song');
    const mum = await (await fetch(`http://127.0.0.1:${s.port}/api/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'mum@example.com', password: 'correct horse', name: 'Mum', adult: true }) })).json();
    assert.equal(await got(song, mum.token), 404);
    await look(put([moon])); assert.equal(await got(song, token), 404); assert.equal(await got(moon, token), 'a moon');
  } finally { await s.close(); }
});

test('a file is taken from "games", or, when that was full, from the one of 16 more its name belongs in', async () => {
  const { fromFeed } = await import('../src/games-feed.js'), name = 'pop-party-270102.0700.orlis', asked = [];
  const r = await fromFeed(name, {}, { fetchImpl: async (u) => { asked.push(u.split('/').at(-2)); return new Response('', { status: asked.length > 1 ? 200 : 404 }); } });
  assert.equal(r.status, 200); assert.deepEqual(asked, ['games', 'games-' + sha256(name)[0]]);
});

test('nothing is taken from a list not signed with the key, or a file that does not match it', async () => {
  const key = keypair(), other = keypair();
  const { s, call, token } = await server(null);
  try {
    const { gamesFeed } = await import('../src/games-feed.js');
    assert.deepEqual(await gamesFeed({ shop: s.store, pub: key.pub, log: () => {}, fetchImpl: release(key, [['bop-the-bears', '261217.1850']], { signWith: other }) }).look(), []);
    assert.deepEqual(await gamesFeed({ shop: s.store, pub: key.pub, log: () => {}, fetchImpl: release(key, [['bop-the-bears', '261217.1850']], { bend: 'bop-the-bears-261217.1850.orlis' }) }).look(), []);
    assert.equal((await call('GET', '/api/store', token)).games.some(x => x.id === 'bop-the-bears'), false);
  } finally { await s.close(); }
});

test('a feed game the owner takes out stays out until a newer version comes', async () => {
  const key = keypair();
  const { s, call, token } = await server(null);
  try {
    const { gamesFeed } = await import('../src/games-feed.js');
    const look = (v) => gamesFeed({ shop: s.store, pub: key.pub, log: () => {}, fetchImpl: release(key, [['bop-the-bears', v]]) }).look();
    await look('261217.1850');
    const r = await fetch(`http://127.0.0.1:${s.port}/api/store/bop-the-bears`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } });
    assert.equal(r.status, 200);
    assert.deepEqual(await look('261217.1850'), [], 'not put back');
    assert.deepEqual(await look('261218.0900'), ['bop-the-bears'], 'a newer one comes');
  } finally { await s.close(); }
});

test('a TV waiting on the Store hears at once when a game arrives', async () => {
  const key = keypair();
  const { s, call, token } = await server(null);
  try {
    const { n } = await call('GET', '/api/store/wait?since=0', token);
    const waiting = call('GET', `/api/store/wait?since=${n}`, token);
    const { gamesFeed } = await import('../src/games-feed.js');
    const t0 = Date.now();
    await gamesFeed({ shop: s.store, pub: key.pub, log: () => {}, fetchImpl: release(key, [['bop-the-bears', '261217.1850']]) }).look();
    const got = await waiting;
    assert.ok(got.n > n, 'the number moved on'); assert.ok(Date.now() - t0 < 5000, 'at once, not after the wait');
  } finally { await s.close(); }
});

test('a game no longer on the list (removed, or back in LABS) leaves the Store; an empty list takes nothing out', async () => {
  const key = keypair();
  const { s, call, token } = await server(null);
  try {
    const { gamesFeed } = await import('../src/games-feed.js');
    const look = (games) => gamesFeed({ shop: s.store, pub: key.pub, log: () => {}, fetchImpl: release(key, games) }).look();
    const here = async () => (await call('GET', '/api/store', token)).games.filter(g => g.auto).map(g => g.id).sort();
    await look([['bop-the-bears', '261217.1850'], ['old-game', '261217.1850']]);
    await look([]);
    assert.deepEqual(await here(), ['bop-the-bears', 'old-game']);
    await look([['bop-the-bears', '261217.1850']]);
    assert.deepEqual(await here(), ['bop-the-bears']);
  } finally { await s.close(); }
});

test('a TV left on, waiting on the Store, does not keep the server from its quiet moment (updates and the daily backup)', async () => {
  const { activity } = await import('../src/http.js');
  const { s, call, token } = await server(null);
  try {
    activity.last = 0;
    await call('GET', '/api/store/wait?since=0', token);
    assert.equal(activity.last, 0);
    await call('GET', '/api/store', token);
    assert.ok(activity.last > 0, 'anything else is someone using it');
  } finally { await s.close(); }
});

test('only the owner\'s family gets games from the feed; other families keep to the release the owner approved (0262)', async () => {
  const key = keypair(), { s, call, token } = await server();
  try {
    const { gamesFeed } = await import('../src/games-feed.js');
    await gamesFeed({ shop: s.store, pub: key.pub, fetchImpl: release(key, [['bop-the-bears', '261217.1850']]), log: () => {} }).look();
    const mum = await (await fetch(`http://127.0.0.1:${s.port}/api/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'mum@example.com', password: 'correct horse', name: 'Mum', adult: true }) })).json();
    const auto = async (t) => (await call('GET', '/api/store', t)).games.filter(g => g.auto).map(g => g.id);
    assert.deepEqual(await auto(token), ['bop-the-bears']); assert.deepEqual(await auto(mum.token), []);
    /* the list the TVs read (app/src/services/own-games.js), just as it was signed */
    const own = await call('GET', '/api/own-games', token), list = Buffer.from(own.list);
    assert.deepEqual(JSON.parse(own.list).games.map(g => g.id), ['bop-the-bears']); assert.deepEqual(own.out, []);
    assert.ok(genuine(list, own.sig, key.pub));
    assert.deepEqual(await call('GET', '/api/own-games', mum.token), { list: null });
    assert.equal((await fetch(`http://127.0.0.1:${s.port}/api/store/bop-the-bears/file`, { headers: { Authorization: `Bearer ${mum.token}` } })).status, 404);
  } finally { await s.close(); }
});

test('automatic updates: the owner turns them off and on, it stays in settings.json, and Update now asks the updater', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-auto-')), status = { update: { state: 'held' } }; let asked = 0; status.updateNow = () => { asked++; };
  const s = await start({ dataDir, port: 0, discoveryPort: false, status });
  await fetch(`http://127.0.0.1:${s.port}/api/signup`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'p@example.com', password: 'correct horse', name: 'Sam', adult: true }) });
  const say = async (body, key = s.manageKey) => (await fetch(`http://127.0.0.1:${s.port}/api/server/updates`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Orlis-Manage': key }, body: JSON.stringify(body) }));
  try {
    assert.equal((await (await say({ auto: false })).json()).auto, false); assert.equal(status.autoUpdate, false);
    assert.equal(JSON.parse(readFileSync(join(dataDir, 'settings.json'), 'utf8')).autoUpdate, false); assert.equal(asked, 0);
    await say({ now: true }); assert.equal(asked, 1);
    assert.equal((await say({ auto: true }, 'nobody')).ok, false); assert.equal(status.autoUpdate, false);
  } finally { await s.close(); }
});
