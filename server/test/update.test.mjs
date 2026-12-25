import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createHash, sign, randomBytes } from 'node:crypto';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, readdirSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import { genuine, updater, newer, PUBKEY, AFTER_UPDATE, UPDATED } from '../src/update.js';
import { backups } from '../src/backup.js';
import { split } from '../parts.mjs';

/* A signing key of our own, in the same shape as Orlis Play's (minisign). */
function keypair(){
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  const raw = publicKey.export({ format: 'der', type: 'spki' }).subarray(12);
  const id = randomBytes(8);
  const pub = Buffer.from(`untrusted comment: test key\n${Buffer.concat([Buffer.from('Ed'), id, raw]).toString('base64')}\n`).toString('base64');
  const signFile = (file) => {
    const s = sign(null, createHash('blake2b512').update(file).digest(), privateKey);
    const trusted = 'timestamp:1\tfile:x';
    const g = sign(null, Buffer.concat([s, Buffer.from(trusted)]), privateKey);
    return Buffer.from(`untrusted comment: sig\n${Buffer.concat([Buffer.from('ED'), id, s]).toString('base64')}\ntrusted comment: ${trusted}\n${g.toString('base64')}\n`).toString('base64');
  };
  return { pub, signFile };
}

test("the server trusts Orlis Play's own update key, and nothing else", () => {
  const conf = JSON.parse(readFileSync(new URL('../../app/client/src-tauri/tauri.conf.json', import.meta.url), 'utf8'));
  assert.equal(PUBKEY, conf.plugins.updater.pubkey);
  const k = keypair(), other = keypair();
  const file = randomBytes(5000), sig = k.signFile(file);
  assert.equal(genuine(file, sig, k.pub), true);
  const bent = Buffer.from(file); bent[100] ^= 1;
  assert.equal(genuine(bent, sig, k.pub), false, 'one byte changed');
  assert.equal(genuine(file, sig, other.pub), false, 'signed by someone else');
  assert.equal(genuine(file, 'nonsense', k.pub), false);
  assert.equal(genuine(file, sig), false, 'not signed with the real key');
});

test('versions compare as numbers', () => {
  assert.ok(newer('0.1.12', '0.1.9')); assert.ok(!newer('0.1.9', '0.1.9')); assert.ok(newer('0.2.0', '0.1.99'));
});

function setup({ version = '0.1.20', bytes = Buffer.from('NEW EXE'), signWith, idle = () => true, supervised = false, status } = {}){
  const dir = mkdtempSync(join(tmpdir(), 'orlis-update-'));
  const exe = join(dir, 'Orlis Server.exe'), dataDir = join(dir, 'Orlis Server data');
  writeFileSync(exe, 'OLD EXE');
  mkdirSync(dataDir); writeFileSync(join(dataDir, 'orlis.db'), 'the family');
  const k = keypair();
  const feed = { version, url: 'https://x/Orlis-Server-new.exe', sha256: createHash('sha256').update(bytes).digest('hex'), signature: (signWith || k).signFile(bytes) };
  const seen = { spawned: null, exited: null, closed: 0, logs: [] };
  const u = updater({
    version: '0.1.10', exe, dataDir, pub: k.pub, wait: 5, supervised,
    backup: () => backups(dataDir, { version: '0.1.10' }).make('update'),
    close: async () => { seen.closed++; },
    fetchImpl: async (url) => url.endsWith('.json')
      ? { ok: true, json: async () => feed }
      : { ok: true, arrayBuffer: async () => bytes },
    spawn: (cmd, args) => { seen.spawned = [cmd, args]; return { unref(){} }; },
    exit: (c) => { seen.exited = c; },
    log: (m) => seen.logs.push(m),
    idle, ...(status ? { status } : {})
  });
  return { u, dir, exe, dataDir, seen };
}

test('a newer, genuine server: backed up, swapped in, started, and this one closes', async () => {
  const { u, dir, exe, dataDir, seen } = setup();
  await u.run();
  await new Promise(r => setTimeout(r, 350));
  assert.equal(readFileSync(exe, 'utf8'), 'NEW EXE');
  assert.equal(readFileSync(join(dir, 'Orlis Server.old.exe'), 'utf8'), 'OLD EXE');
  const [b] = backups(dataDir).list();
  assert.equal(b.reason, 'update');
  assert.equal(readFileSync(join(dataDir, 'backups', b.id, 'orlis.db'), 'utf8'), 'the family');
  assert.deepEqual(seen.spawned, [exe, [AFTER_UPDATE]]);
  assert.equal(seen.closed, 1); assert.equal(seen.exited, 0);
  u.tidy();
  assert.ok(!existsSync(join(dir, 'Orlis Server.old.exe')), 'the old one is tidied away next time');
});

test('under the tray, it hands over by exiting: the tray starts the new one', async () => {
  const { u, exe, seen } = setup({ supervised: true });
  await u.run();
  await new Promise(r => setTimeout(r, 200));
  assert.equal(readFileSync(exe, 'utf8'), 'NEW EXE');
  assert.equal(seen.spawned, null);
  assert.equal(seen.exited, UPDATED);
});

test('not signed with the key, or not newer: nothing changes', async () => {
  for (const opts of [{ signWith: keypair() }, { version: '0.1.10' }]){
    const { u, dir, exe, seen } = setup(opts);
    await u.run();
    assert.equal(readFileSync(exe, 'utf8'), 'OLD EXE');
    assert.deepEqual(readdirSync(dir).sort(), ['Orlis Server data', 'Orlis Server.exe']);
    assert.equal(seen.spawned, null); assert.equal(seen.closed, 0);
  }
});

test('it waits for a quiet moment before swapping', async () => {
  let asked = 0;
  const { u, exe, seen } = setup({ idle: () => ++asked > 3 });
  await u.run();
  assert.ok(asked > 3, 'it kept checking until nobody was using it');
  assert.equal(readFileSync(exe, 'utf8'), 'NEW EXE');
  assert.equal(seen.closed, 1);
});

test('with automatic updates off, it says one is ready and downloads nothing until Update now (0262)', async () => {
  const status = { update: {}, autoUpdate: false }, { u, exe, seen } = setup({ status, idle: () => false });
  await u.run();
  assert.equal(status.update.state, 'held'); assert.equal(status.update.version, '0.1.20'); assert.equal(readFileSync(exe, 'utf8'), 'OLD EXE');
  await u.run(true);
  assert.equal(readFileSync(exe, 'utf8'), 'NEW EXE'); assert.equal(seen.closed, 1);
});

test('offline: it says so, and changes nothing', async () => {
  const { exe, dataDir } = setup();
  const logs = [];
  const u = updater({ version: '0.1.10', exe, dataDir, close: async () => {}, exit: () => {}, log: (m) => logs.push(m),
    fetchImpl: async () => { throw new Error('offline'); } });
  await u.run();
  assert.equal(readFileSync(exe, 'utf8'), 'OLD EXE');
  assert.match(logs.join(' '), /try again later/);
});

/* a small exe in the shape of ours: headers, Node's code, then the resources with the server's own code and a big data file in them */
function fakeExe(node, code, data){
  const h = Buffer.alloc(512);
  h.writeUInt32LE(64, 0x3c); h.writeUInt16LE(2, 64 + 6); h.writeUInt16LE(0, 64 + 20);
  const section = (i, name, at) => { h.write(name, 88 + 40 * i, 'latin1'); h.writeUInt32LE(at, 88 + 40 * i + 20); };
  section(0, '.text', 512); section(1, '.rsrc', 512 + node.length);
  h.writeUInt32LE(code.length, 300);
  return Buffer.concat([h, node, code, data, Buffer.from('the end')]);
}

test('only the parts that changed are downloaded; if they don\'t add up, the whole exe is', async () => {
  const node = randomBytes(50000), data = randomBytes(9000);
  const was = fakeExe(node, randomBytes(700), data), now = fakeExe(node, randomBytes(900), data);
  const parts = split(now, [data]).map((p, i) => ({ bytes: p.length, sha256: createHash('sha256').update(p).digest('hex'), head: p.subarray(0, 64).toString('base64'), url: `https://x/part-${i}`, p }));
  assert.deepEqual(parts.map(p => p.bytes), [512, 50000, 900, 9000, 7]);
  const k = keypair(), dir = mkdtempSync(join(tmpdir(), 'orlis-parts-')), exe = join(dir, 'Orlis Server.exe');
  writeFileSync(exe, was);
  const feed = { version: '0.1.20', url: 'https://x/whole', sha256: createHash('sha256').update(now).digest('hex'), signature: k.signFile(now), parts };
  for (const broken of [false, true]){
    const asked = [];
    const u = updater({ version: '0.1.10', exe, dataDir: dir, pub: k.pub, close: async () => {}, fetchImpl: async (url) => {
      asked.push(url.split('/').pop());
      const part = parts.find(p => p.url === url);
      return { ok: true, json: async () => feed, arrayBuffer: async () => part ? brotliCompressSync(broken ? randomBytes(9) : part.p) : now };
    } });
    const found = await u.find();
    assert.ok(found.bytes.equals(now));
    assert.deepEqual(asked.slice(1), broken ? ['part-0', 'part-2', 'whole'] : ['part-0', 'part-2']);
  }
});
