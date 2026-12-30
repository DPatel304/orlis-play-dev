/* Our own games, downloaded when picked and kept (src/services/own-games.js; the owner, 2026-12-30). The server, the storage and the signature check are stand-ins (io). */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES, about, byId } from '../src/games/index.js';
import { builtInSources, homeGames, mergedAt, packGame } from '../kit/build-feed.mjs';
import { needsOf } from '../kit/live.mjs';
import { writeOrlis, sha256 } from '../../server/src/orlis-file.js';

const NEVER = 'x'.repeat(64);
let own, io, disk, net, room, asked, size;
/* a game for the list, and its file */
function pack(id, version, { needs = [], says = version, code = NEVER } = {}){
  const file = writeOrlis({ 'manifest.json': '{}', 'game.js': `return { id: '${id}', says: '${says}', create(){ return {}; } };` });
  net.files[id] = file;
  return { id, name: id, version, sha256: sha256(file), bytes: file.length, code, needs, game: { id, name: id, desc: 'a test' } };
}
const serve = (...games) => { net.list = { list: JSON.stringify({ games }), sig: 'good', out: [] }; };
/* the app, closed and opened again: the same disk */
let turn = 0;
async function open(){
  for (let i = GAMES.length; i--;) if (/^t-/.test(GAMES[i].id)) GAMES.splice(i, 1);
  own = await import(`../src/services/own-games.js?${++turn}`); io = own.io;
  Object.assign(io, {
    built: { at: '261201.0000', codes: { 'pop-party': 'same' } },
    all: async () => [...disk.info.values()].map(r => ({ ...r })), script: async (id) => disk.script.get(id),
    put: async (info, script) => { if (script && disk.script.size >= room && !disk.script.has(info.id)) throw new Error('QuotaExceededError'); disk.info.set(info.id, { ...info }); if (script) disk.script.set(info.id, script); },
    drop: async (id) => { disk.info.delete(id); disk.script.delete(id); },
    list: async () => { if (net.down) throw new Error('down'); return net.list; },
    signed: async (_, sig) => sig === 'good',
    file: async (id) => { asked.push(id); if (net.down) throw new Error('down'); const bend = net.broken-- > 0; return new Response(bend ? net.files[id].subarray(0, 40) : net.files[id]); },
    disk: async () => size, wait: async () => {}
  });
  await own.loadOwn();
}
beforeEach(async () => { disk = { info: new Map(), script: new Map() }; net = { files: {}, list: { list: null } , down: false, broken: 0 }; room = 9; asked = []; size = null; await open(); });

test('on Home before it is downloaded; downloaded when picked, saying how far; played again, and after a restart with no server, from this PC', async () => {
  serve(pack('t-a', '1.1'));
  assert.deepEqual(await own.refreshOwn(), ['t-a']);
  assert.equal(byId('t-a').desc, 'a test'); assert.equal(about({ id: 't-a' }).desc, 'a test'); assert.equal(own.isHere('t-a'), false); assert.deepEqual(asked, []);
  const far = [];
  assert.equal((await own.ownGame('t-a', (k) => far.push(k))).says, '1.1');
  assert.equal(far.at(-1), 1); assert.equal(own.isHere('t-a'), true);
  await own.ownGame('t-a'); assert.deepEqual(asked, ['t-a']);
  await open(); net.down = true;
  assert.ok(byId('t-a'), 'on Home from the list kept here');
  assert.equal((await own.ownGame('t-a')).says, '1.1'); assert.deepEqual(asked, ['t-a']);
});

test('a download that breaks off is tried again; one that never comes whole says so, and nothing is kept', async () => {
  serve(pack('t-a', '1.1')); await own.refreshOwn();
  net.broken = 2; assert.equal((await own.ownGame('t-a')).says, '1.1'); assert.equal(asked.length, 3);
  serve(pack('t-b', '1.1')); await own.refreshOwn();
  net.broken = 9; await assert.rejects(own.ownGame('t-b'), /didn't finish/); assert.equal(own.isHere('t-b'), false); assert.equal(disk.script.has('t-b'), false);
  net.broken = 0; net.down = true; await assert.rejects(own.ownGame('t-b'), /can't be reached/);
});

test('over the limit, only games not played for 6 months go, longest ago first, and they can be had again', async () => {
  const ids = ['t-a', 't-b', 't-c', 't-d']; serve(...ids.map(id => pack(id, '1.1'))); await own.refreshOwn();
  for (const id of ids.slice(0, 3)) await own.ownGame(id);
  const has = (id, months, MB) => Object.assign(disk.info.get(id), { used: Date.now() - months * 31 * 864e5, bytes: MB * 1e6 });
  const kept = async (drive) => { size = drive; await open(); await own.ownGame('t-d'); const k = [...disk.script.keys()].sort().join(' '); await io.drop('t-d'); return k; };
  has('t-a', 9, 100); has('t-b', 7, 100); has('t-c', 5, 100);
  assert.equal(await kept([64e9, 20e9]), 't-a t-b t-c t-d', 'plenty of room: however old, they stay');
  assert.equal(await kept([64e9, 2e9]), 't-b t-c t-d', 'nearly full (230 MB for games): only as many as it takes');
  has('t-c', 5, 900);
  assert.equal(await kept([32e9, 20e9]), 't-c t-d', 'a small drive (640 MB): the one played within 6 months stays, though over the limit');
  assert.equal((await own.ownGame('t-a')).says, '1.1');
  has('t-c', 7, 240); assert.equal(await kept(null), 't-a t-c t-d', 'a drive that does not say: 250 MB');
  has('t-c', 7, 260); assert.equal(await kept(null), 't-a t-d');
});

test('the disk itself full: the game played longest ago makes room; no room at all, and the new one still plays', async () => {
  serve(pack('t-a', '1.1'), pack('t-b', '1.1'), pack('t-c', '1.1')); await own.refreshOwn();
  room = 2;
  for (const id of ['t-a', 't-b', 't-a', 't-c']){ await own.ownGame(id); await new Promise(r => setTimeout(r, 3)); }
  assert.deepEqual([...disk.script.keys()].sort(), ['t-a', 't-c']); assert.equal(own.isHere('t-b'), false);
  room = 0; for (const id of ['t-a', 't-c']) await io.drop(id);
  assert.equal((await own.ownGame('t-b')).says, '1.1'); assert.equal(own.isHere('t-b'), false);
});

test('an update in the background does not count as playing', async () => {
  serve(pack('t-a', '1.1')); await own.refreshOwn(); await own.ownGame('t-a');
  disk.info.get('t-a').used = 5; await open();
  serve(pack('t-a', '1.2')); await own.refreshOwn(); await own.updateOwn();
  assert.equal(disk.info.get('t-a').version, '1.2'); assert.equal(disk.info.get('t-a').used, 5);
});

test('a newer version comes in the background and plays from the next round on; a game taken off the list goes', async () => {
  serve(pack('t-a', '1.1'), pack('t-b', '1.1')); await own.refreshOwn();
  const g = byId('t-a'); await own.ownGame('t-a');
  serve(pack('t-a', '1.2'), pack('t-b', '1.2')); assert.deepEqual(await own.refreshOwn(), []); await own.updateOwn();
  assert.deepEqual(asked, ['t-a', 't-a'], 'only the one kept here');
  assert.equal((await own.ownGame('t-a')).says, '1.2'); assert.equal(byId('t-a'), g);
  serve(pack('t-b', '1.2')); await own.refreshOwn(); await own.updateOwn();
  assert.equal(byId('t-a'), undefined); assert.equal(disk.script.has('t-a'), false);
});

test('a list not signed by Orlis Play is not taken; nor a file that is not the one listed', async () => {
  serve(pack('t-a', '1.1')); net.list.sig = 'bad';
  assert.equal(await own.refreshOwn(), null); assert.equal(byId('t-a'), undefined);
  net.list.sig = 'good'; await own.refreshOwn(); pack('t-a', '1.1', { says: 'someone else\'s' });
  await assert.rejects(own.ownGame('t-a'), /didn't finish/);
});

test('a game that asks for a live part this app lacks says to update', async () => {
  serve(pack('t-a', '1.1', { needs: ['ui/crew noSuchThing'] })); await own.refreshOwn();
  await assert.rejects(own.ownGame('t-a'), /newest Orlis Play/);
});

test('a game built into the app plays from there unless the listed one is newer and different; in development always', async () => {
  const listed = async (version, code) => { await open(); serve(pack('pop-party', version, { code })); await own.refreshOwn(); await own.updateOwn(); return (await own.ownGame('pop-party'))?.says || 'built in'; };
  assert.equal(await listed('261202.0000', 'same'), 'built in');
  assert.equal(await listed('261130.0000', 'other'), 'built in');
  assert.equal(await listed('261202.0000', 'other'), '261202.0000');
  await open(); io.built = { dev: true };
  assert.equal(await own.ownGame('pop-party'), null);
  /* the app catches up: its own copy again */
  await open(); io.built = { at: '261203.0000', codes: {} }; await own.updateOwn();
  assert.equal(await own.ownGame('pop-party'), null); assert.equal(disk.script.has('pop-party'), false);
});

test('the feed sends out only the games on Home, each with the kit it uses and asking the app only for live parts', async () => {
  const src = `export const SOURCES = {\n  'alpha': () => import('./alpha/game.js'),\n  'beta': () => import('./beta/3d/game.js'),\n  'gamma': () => import('./gamma/game.js')\n};\nexport const GAMES = [\n  'alpha', 'beta'\n].map(entry);\nexport const LABS = ['gamma'];`;
  assert.deepEqual([...homeGames(src)], [['alpha', 'alpha/game.js'], ['beta', 'beta/3d/game.js']]);
  assert.ok(!homeGames().has('spring-sandbox'), 'a folder no list names');
  const p = await packGame('pop-party');
  assert.equal(p.manifest.kit, 4, 'an app from before these games leaves the file alone');
  assert.equal(p.game.name, 'Pop Party');
  assert.deepEqual(p.needs, needsOf(p.code)); assert.ok(p.needs.some(n => n.startsWith('audio/sound ')));
  assert.doesNotMatch(p.code, /WebAssembly/);
});

test('the app notes what each game built into it is, dated as the feed dates them', async () => {
  assert.match(readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8'), /command === 'build' \? await builtInSources\(\) : \{ dev: true \}/);
  assert.match(mergedAt(), /^\d{6}\.\d{4}$/);
  assert.deepEqual(Object.keys((await builtInSources()).codes), [...homeGames().keys()]);
});
