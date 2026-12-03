import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, unlinkSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { start } from '../src/app.js';
import { writeOrlis, readOrlis, manifestOf } from '../src/orlis-file.js';

const game = (id, version, name = 'Test Game') => writeOrlis({
  'manifest.json': JSON.stringify({ format: 1, kit: 1, id, name, version, blurb: 'A test', players: [1, 4] }),
  'game.js': `export default { id: '${id}', name: '${name}', create(){ return {}; } };`
});

async function fresh(starters = [], dataDir = mkdtempSync(join(tmpdir(), 'orlis-store-'))){
  const s = await start({ dataDir, port: 0, discoveryPort: false, starters });
  const base = `http://127.0.0.1:${s.port}`;
  const call = async (method, path, body, token) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    const type = r.headers.get('content-type') || '';
    return type.includes('json') ? { status: r.status, ...(await r.json()) } : { status: r.status, bytes: Buffer.from(await r.arrayBuffer()), name: r.headers.get('content-disposition') };
  };
  const me = await call('POST', '/api/signup', { email: 'p@example.com', password: 'correct horse', name: 'Sam', adult: true });
  return { s, dataDir, call, token: me.token };
}

test('.orlis files round-trip, and their manifests are checked', () => {
  const f = game('pop-party', '1.0', 'Pop Party');
  const parts = readOrlis(f);
  assert.equal(manifestOf(parts).name, 'Pop Party');
  assert.match(parts['game.js'].toString(), /export default/);
  assert.throws(() => readOrlis(Buffer.from('nope')), /not an .orlis file/);
  assert.throws(() => manifestOf(readOrlis(writeOrlis({ 'manifest.json': '{"format":1,"id":"Bad Id!","name":"x","version":"1.0"}', 'game.js': '' }))), /bad game id/);
  const broken = Buffer.from(f); broken[60] ^= 0xff;      /* (inside the first part's data) */
  assert.throws(() => readOrlis(broken));
});

test('a new server comes with its starter games, in the Store', async () => {
  const { s, call, token } = await fresh([{ name: 'pop-party.orlis', data: game('pop-party', '1.0', 'Pop Party') }]);
  try {
    const list = await call('GET', '/api/store', null, token);
    assert.deepEqual(list.games.map(g => [g.id, g.name, g.version]), [['pop-party', 'Pop Party', '1.0']]);
    assert.ok(list.games[0].sha256.length === 64 && list.games[0].bytes > 100);
    assert.equal(list.games[0].file, undefined, 'the server\'s own file names stay private');
  } finally { await s.close(); }
});

test('downloading a game: signed in only, the file as it is', async () => {
  const { s, call, token } = await fresh([{ name: 'pop-party.orlis', data: game('pop-party', '1.0') }]);
  try {
    assert.equal((await call('GET', '/api/store/pop-party/file')).status, 401);
    const got = await call('GET', '/api/store/pop-party/file', null, token);
    assert.equal(got.status, 200);
    assert.equal(manifestOf(readOrlis(got.bytes)).id, 'pop-party');
    assert.match(got.name, /pop-party-1\.0\.orlis/);
    assert.equal((await call('GET', '/api/store/nothing/file', null, token)).status, 404);
  } finally { await s.close(); }
});

test('a server meeting its own games folder for the first time adopts what is in it (once); the newer version wins', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-store-'));
  mkdirSync(join(dataDir, 'games'));
  /* (what an owner's folder looks like from before there were seals: files put there by hand) */
  writeFileSync(join(dataDir, 'games', 'castle.orlis'), game('castle', '1.0', 'Castle'));
  writeFileSync(join(dataDir, 'games', 'castle-new.orlis'), game('castle', '1.2', 'Castle'));
  writeFileSync(join(dataDir, 'games', 'junk.orlis'), 'not a game');
  const { s, call, token } = await fresh([], dataDir);
  try {
    const list = await call('GET', '/api/store', null, token);
    assert.deepEqual(list.games.map(g => [g.id, g.version]), [['castle', '1.2']], 'one entry, the newest; junk ignored');
    assert.equal(s.store.adopted, 2);
    unlinkSync(join(s.store.dir, 'castle-new.orlis'));
    assert.equal((await call('GET', '/api/store', null, token)).games[0].version, '1.0');
    /* from now on a file put there by hand is not adopted (decision 0090) */
    writeFileSync(join(s.store.dir, 'later.orlis'), game('later', '1.0', 'Later'));
    assert.deepEqual((await call('GET', '/api/store', null, token)).games.map(g => g.id), ['castle']);
  } finally { await s.close(); }
  const again = await start({ dataDir, port: 0, discoveryPort: false });
  try { assert.deepEqual((await again.store.games()).map(g => g.id), ['castle'], 'a restart adopts nothing more'); assert.equal(again.store.adopted, 0); }
  finally { await again.close(); }
});

test('starter games: an update replaces an older one, but one the owner removed stays removed', async () => {
  const dataDir = mkdtempSync(join(tmpdir(), 'orlis-store-'));
  let r = await fresh([{ name: 'pop-party.orlis', data: game('pop-party', '1.0') }], dataDir);
  const file = join(r.s.store.dir, 'pop-party.orlis');
  await r.s.close();
  r = { s: await start({ dataDir, port: 0, discoveryPort: false, starters: [{ name: 'pop-party.orlis', data: game('pop-party', '1.1') }] }) };
  assert.equal((await r.s.store.games())[0].version, '1.1', 'brought up to date');
  await r.s.close();
  unlinkSync(file);
  r = { s: await start({ dataDir, port: 0, discoveryPort: false, starters: [{ name: 'pop-party.orlis', data: game('pop-party', '1.1') }] }) };
  assert.ok(!existsSync(file), 'not put back');
  assert.equal((await r.s.store.games()).length, 0);
  await r.s.close();
});

test("a game's Store page details pass through, tidied; anything unknown is dropped", () => {
  const m = manifestOf(readOrlis(writeOrlis({
    'manifest.json': JSON.stringify({ format: 1, kit: 2, id: 'hop', name: 'Hop', version: '1.0',
      about: 'x'.repeat(900), uses: 'body', ages: 4, tags: ['Party', 7, 'a'.repeat(40)],
      howto: [{ move: 'jump', title: 'Jump', line: 'Over the logs' }, { move: 'teleport', title: 'No' }],
      secret: 'dropped' }),
    'game.js': ''
  })));
  assert.equal(m.about.length, 600);
  assert.equal(m.uses, 'body');
  assert.equal(m.ages, 4);
  assert.deepEqual(m.tags, ['Party', 'a'.repeat(20)]);
  assert.deepEqual(m.howto, [{ move: 'jump', title: 'Jump', line: 'Over the logs' }]);
  assert.equal(m.secret, undefined);
  const plain = manifestOf(readOrlis(game('plain', '1.0')));
  assert.equal(plain.uses, ''); assert.equal(plain.ages, null); assert.deepEqual(plain.howto, []);
});

test('the Store says when each game was added', async () => {
  const { s, call, token } = await fresh([{ name: 'pop-party.orlis', data: game('pop-party', '1.0', 'Pop Party') }]);
  try {
    const { games } = await call('GET', '/api/store', null, token);
    assert.ok(!Number.isNaN(Date.parse(games[0].added)));
  } finally { s.close(); }
});
