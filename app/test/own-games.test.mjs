/* Our own games, downloaded when picked and kept (src/services/own-games.js; the owner, 2026-12-30). The server, the storage and the signature check are stand-ins (io). */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAMES, about, byId } from '../src/games/index.js';
import { builtInSources, homeGames, mergedAt, packGame } from '../kit/build-feed.mjs';
import { split } from '../kit/download-build.mjs';
import { needsOf } from '../kit/live.mjs';
import { FILES } from '../src/toolbox/art-slots.js';
import { clipOf, coverPics, wanted } from '../src/toolbox/covers.js';
import { songById } from '../src/audio/songs.js';
import { writeOrlis, sha256 } from '../../server/src/orlis-file.js';

const NEVER = 'x'.repeat(64);
let own, io, disk, net, room, asked, size;
/* a game for the list, and its file */
function pack(id, version, { needs = [], says = version, code = NEVER, files = [] } = {}){
  const file = writeOrlis({ 'manifest.json': '{}', 'game.js': `return { id: '${id}', says: '${says}', create(){ return {}; } };` });
  net.files[id] = file;
  return { id, name: id, version, sha256: sha256(file), bytes: file.length, code, needs, files, game: { id, name: id, desc: 'a test' } };
}
/* a song, picture or model for the list */
const file = (name, text) => { const b = Buffer.from(text); net.files[sha256(b)] = b; net.table[name] = { sha256: sha256(b), bytes: b.length }; return sha256(b); };
const serve = (...games) => { net.list = { list: JSON.stringify({ games, files: net.table }), sig: 'good', out: [] }; };
/* the app, closed and opened again: the same disk */
let turn = 0;
async function open(){
  for (let i = GAMES.length; i--;) if (/^t-/.test(GAMES[i].id)) GAMES.splice(i, 1);
  own = await import(`../src/services/own-games.js?${++turn}`); io = own.io;
  Object.assign(io, {
    built: { at: '261201.0000', codes: { 'pop-party': 'same' } },
    all: async () => [...disk.info.values()].map(r => ({ ...r })), script: async (id) => disk.script.get(id),
    blob: async (sha) => disk.file.get(sha),
    put: async (info, script, files = new Map()) => { if (script && disk.script.size >= room && !disk.script.has(info.id)) throw new Error('QuotaExceededError'); disk.info.set(info.id, { ...info }); if (script) disk.script.set(info.id, script); for (const [sha, b] of files) disk.file.set(sha, b); },
    drop: async (id, shas = []) => { disk.info.delete(id); disk.script.delete(id); for (const sha of shas) disk.file.delete(sha); },
    list: async () => { if (net.down) throw new Error('down'); return net.list; },
    signed: async (_, sig) => sig === 'good',
    get: async (path) => { const id = path.split('/').slice(3).join('/').replace('/file', ''); asked.push(id); if (net.down) throw new Error('down'); const bend = net.broken-- > 0; return new Response(bend ? net.files[id].subarray(0, -1) : net.files[id]); },
    disk: async () => size, wait: async () => {}
  });
  await own.loadOwn();
}
beforeEach(async () => { disk = { info: new Map(), script: new Map(), file: new Map() }; net = { files: {}, table: {}, list: { list: null } , down: false, broken: 0 }; room = 9; asked = []; size = null; await open(); });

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

test('music and art: each downloaded once, however many games use it, and kept while a game here does', async () => {
  const [song, moon, sun] = [file('song/t-tune', 'la la'), file('picture/t-moon', 'moon'), file('picture/t-sun', 'sun')];
  serve(pack('t-a', '1.1', { files: ['song/t-tune', 'picture/t-moon'] }), pack('t-b', '1.1', { files: ['picture/t-moon', 'picture/t-sun'] })); await own.refreshOwn();
  const far = []; await own.ownGame('t-a', (k) => far.push(k));
  assert.deepEqual(asked, ['t-a', song, moon]); assert.equal(far.at(-1), 1); assert.ok(far.every((k, i) => !i || k >= far[i - 1]));
  assert.match(songById('t-tune').src, /^blob:/); assert.ok(FILES['t-moon']);
  asked = []; await own.ownGame('t-b'); assert.deepEqual(asked, ['t-b', sun], 'the moon is here already');
  /* one goes: what the other uses stays */
  serve(pack('t-b', '1.1', { files: ['picture/t-moon', 'picture/t-sun'] })); await own.refreshOwn(); await own.updateOwn();
  assert.deepEqual([...disk.file.keys()].sort(), [moon, sun].sort());
  /* a picture painted again, the game's code the same: it comes in the background, and the old one goes */
  asked = []; const moon2 = file('picture/t-moon', 'a new moon');
  serve(pack('t-b', '1.1', { files: ['picture/t-moon', 'picture/t-sun'] })); await own.refreshOwn(); await own.updateOwn();
  assert.ok(asked.includes(moon2) && !asked.includes(sun)); assert.deepEqual([...disk.file.keys()].sort(), [moon2, sun].sort());
  await open(); net.down = true; asked = []; assert.equal((await own.ownGame('t-b')).says, '1.1'); assert.deepEqual(asked, [], 'whole with no server');
});

test('a game in the app whose music and art are not: they come when it is picked, and without the server it plays all the same', async () => {
  const drum = file('song/t-drum', 'boom'); serve(); io.built = { at: '261201.0000', codes: {}, uses: { 'puff-up': ['song/t-drum'] } };
  net.down = true; assert.equal(await own.ownGame('puff-up'), null); assert.equal(disk.file.size, 0);
  net.down = false; assert.equal(await own.ownGame('puff-up'), null); assert.deepEqual([...disk.file.keys()], [drum]);
  await own.updateOwn(); assert.equal(disk.file.size, 1);
});

test('a new game\'s tile comes before it is on Home, its wide scene and preview when they are wanted, each once; all are there after a restart with no server, and go with the game', async () => {
  const sha = file('cover/t-new', 'its cover'), wide = file('cover/t-new-wide', 'its scene'), clip = file('clip/t-new', 'its preview'), g = { ...pack('t-new', '261202.0000'), covers: ['cover/t-new', 'cover/t-new-wide', 'clip/t-new'] };
  serve(g); net.files[sha] = Buffer.from('spoiled');
  await own.refreshOwn(); assert.ok(byId('t-new'), 'one that does not come does not keep the game away'); assert.equal(coverPics('t-new'), null);
  net.files[sha] = Buffer.from('its cover'); asked = [];
  await own.refreshOwn(); assert.deepEqual(asked, [sha], 'only the tile'); assert.ok(coverPics('t-new').square); assert.equal(coverPics('t-new').wide, null); assert.equal(clipOf('t-new'), null);
  assert.equal(await own.refreshOwn(), null, 'and then nothing more');
  net.down = true; assert.equal(await wanted('clip/t-new'), false); net.down = false; await new Promise(r => setTimeout(r)); asked = [];
  assert.deepEqual(await Promise.all([wanted('clip/t-new'), wanted('clip/t-new'), wanted('cover/t-new-wide')]), [true, true, true]); assert.ok(clipOf('t-new') && coverPics('t-new').wide);
  assert.deepEqual(asked.sort(), [clip, wide].sort(), 'each once'); assert.equal(await wanted('clip/t-gone'), false);
  net.down = true; await open(); assert.ok(byId('t-new')); assert.deepEqual([...disk.file.keys()].sort(), [sha, wide, clip].sort()); assert.equal(await wanted('clip/t-new'), true, 'from this PC');
  net.down = false; serve(); await own.refreshOwn(); assert.equal(disk.file.size, 0);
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
  /* (put back to an older version, 0305: that one, though this app is newer) */
  await open(); Object.assign(io.built, { at: '261203.0000', held: ['pop-party'] }); serve(pack('pop-party', '261202.0000.1')); await own.refreshOwn(); await own.updateOwn();
  assert.equal((await own.ownGame('pop-party'))?.says, '261202.0000.1');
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

test('an app whose games are downloaded brings the songs, pictures and models games share, within their size limit (app/budget.json)', async () => {
  const s = await split(), has = (l, f) => l.some(a => a.path.endsWith('/' + f)), mb = s.with.reduce((n, f) => n + f.bytes, 0) / 1048576;
  const most = JSON.parse(readFileSync(new URL('../budget.json', import.meta.url), 'utf8')).sharedFilesMB;
  assert.ok(has(s.with, 'leaf-pile.ogg'), 'a song many games play'); assert.ok(has(s.away, 'ninja-course/song.ogg'), 'a song one game plays');
  assert.ok(mb <= most, `The shared songs, pictures and models are ${mb.toFixed(1)} MB, over their limit of ${most} MB (app/budget.json).`);
});
