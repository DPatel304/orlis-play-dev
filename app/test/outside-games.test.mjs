/* Decision 0090: the only games anywhere in the app are the built-in ones, the family's Store (and its drafts being tested), and what
   this family made in its own Create. A game from outside is refused: never listed, never started. Each test is a closed door. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { account } from '../src/services/account.js';
import { making } from '../src/ui/create/making.js';
import { creations, ours } from '../src/create/creations.js';
import { fromHere } from '../src/services/library.js';
import { pack, newGame } from '../src/toolbox/creator-kit.js';
import { readOrlis, sha256 } from '../src/toolbox/orlis-file.js';
import { start } from '../../server/src/app.js';
import { writeOrlis as writeServerOrlis } from '../../server/src/orlis-file.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';

const SRC = new URL('../src/', import.meta.url).pathname;
const STAMP = (c) => c.repeat(40);

/* ---------- Create Pro's game folders on this PC ---------- */

/* the Windows app standing in: folders on disk (what games_list would give), and which stamps the family's server knows */
function rig({ folders = [], known = [], reach = true, sid = 'srv-1' } = {}){
  const calls = [], asked = [];
  window.__TAURI__ = { core: { invoke: async (c, a) => {
    calls.push([c, a && (a.folder || a.name)]);
    if (c === 'games_list') return folders;
    if (c === 'game_make'){ const n = a.name; folders.push({ folder: n, manifest: a.files['orlis.json'], changed: 1, made: JSON.parse(a.files['.orlis/made.json']) }); return n; }
    if (c === 'game_read') return { game: 'x', manifest: '{}' };
    if (c === 'claude_open') return { opened: true };
    return null;
  } } };
  account.state = { token: 't', server: { url: 'http://x', id: sid }, account: { id: 'a', role: 'creator' }, household: { id: 'h1', name: 'The Lees' }, profiles: [], current: null };
  account.call = async (method, path, body) => {
    asked.push([method, path, body]);
    if (!reach){ throw Object.assign(new Error('offline'), { status: 0 }); }
    if (path === '/api/making/verify') return { ok: body.items.filter(i => known.includes(i.stamp)).map(i => i.id), server: sid };
    if (path === '/api/making/start') return { id: 'making-' + body.gameId, gameId: body.gameId, server: sid, stamp: STAMP('a') };
    return {};
  };
  return { calls, asked, folders };
}
const folder = (name, id, over = {}) => ({ folder: name, manifest: JSON.stringify({ id, name, version: '0.1' }), changed: 1, made: { server: 'srv-1', id: 'm-' + id, gameId: id, stamp: STAMP('b') }, ...over });
const forget = () => { try { localStorage.clear(); } catch {} making._known = new Map(); };

test('a game folder copied onto the PC with no stamp, another server\'s, or one the server does not know is not listed, and cannot be opened', async () => {
  forget();
  const r = rig({
    known: [STAMP('b')],
    folders: [
      folder('Mine', 'mine-aaaa'),                                                          /* made here: stamped and known */
      folder('Emailed', 'emailed-bbbb', { made: undefined }),                               /* no stamp */
      folder('Foreign', 'foreign-cccc', { made: { server: 'srv-9', id: 'm-f', gameId: 'foreign-cccc', stamp: STAMP('b') } }),   /* another family's server */
      folder('Forged', 'forged-dddd', { made: { server: 'srv-1', id: 'm-x', gameId: 'forged-dddd', stamp: STAMP('c') } }),      /* a stamp the server never gave */
      folder('Swapped', 'swapped-eeee', { made: { server: 'srv-1', id: 'm-s', gameId: 'some-other-game', stamp: STAMP('b') } }) /* a real stamp, on another game */
    ]
  });
  const list = await making.list();
  assert.deepEqual(list.map(g => g.folder), ['Mine']);
  for (const bad of ['Emailed', 'Foreign', 'Forged', 'Swapped']){
    await assert.rejects(() => making.read(bad), /wasn’t made in this family’s Create/, bad);
    await assert.rejects(() => making.openClaude(bad), /wasn’t made/, bad);
    await assert.rejects(() => making.show(bad), /wasn’t made/, bad);
    await assert.rejects(() => making.note(bad, 'x'), /wasn’t made/, bad);
    await assert.rejects(() => making.setVersion(bad, '0.2'), /wasn’t made/, bad);
    assert.equal(making.stampOf(bad), null, 'nothing to send it up with');
  }
  assert.ok(!r.calls.some(([c, f]) => ['game_read', 'claude_open', 'game_write', 'game_show', 'game_version'].includes(c) && f !== 'Mine'), 'the Windows app was never asked to open one of them');
  assert.deepEqual(making.stampOf('Mine'), { id: 'm-mine-aaaa', stamp: STAMP('b') });
  assert.deepEqual((await making.read('Mine')).game, 'x');
});

test('a game made here still lists and opens with the server out of reach; one never confirmed does not', async () => {
  forget();
  rig({ known: [STAMP('b')], folders: [folder('Mine', 'mine-aaaa')] });
  assert.equal((await making.list()).length, 1, 'confirmed once, while the server was in reach');
  /* the server goes away; a new folder shows up that has never been confirmed */
  const r = rig({ reach: false, folders: [folder('Mine', 'mine-aaaa'), folder('Fresh', 'fresh-ffff', { made: { server: 'srv-1', id: 'm-fresh', gameId: 'fresh-ffff', stamp: STAMP('b') } })] });
  assert.deepEqual((await making.list()).map(g => g.folder), ['Mine'], 'what was confirmed is still a game; what was not is not');
  assert.ok((await making.read('Mine')).game);
  assert.ok(r.asked.some(a => a[1] === '/api/making/verify'), 'it did try to ask');
});

test('what was confirmed on one server is not a game on another', async () => {
  forget();
  rig({ known: [STAMP('b')], folders: [folder('Mine', 'mine-aaaa')] });
  assert.equal((await making.list()).length, 1);
  rig({ reach: false, sid: 'srv-2', folders: [folder('Mine', 'mine-aaaa')] });
  assert.equal((await making.list()).length, 0, 'signed in to another server: that game is not this family\'s');
});

test('Create starts a game by asking the family\'s server for its stamp, which goes in its folder; with no server, no new game', async () => {
  forget();
  const r = rig({});
  const made = await making.make({ name: 'Bird Hoops', idea: 'Flap to fly' });
  const start = r.asked.find(a => a[1] === '/api/making/start');
  assert.ok(start && /^bird-hoops-/.test(start[2].gameId));
  const f = r.folders.find(x => x.folder === made.folder);
  assert.equal(f.made.stamp, STAMP('a')); assert.equal(f.made.server, 'srv-1'); assert.equal(f.made.gameId, made.id);
  assert.deepEqual((await making.list()).map(g => g.folder), [made.folder], 'and it is listed (the server says yes)');
  assert.deepEqual(making.stampOf(made.folder), { id: f.made.id, stamp: STAMP('a') });
  const off = rig({ reach: false });
  await assert.rejects(() => making.make({ name: 'Nope', idea: '' }), /can’t reach your family’s server/);
  assert.ok(!off.calls.some(([c]) => c === 'game_make'), 'no folder was made');
});

test('a game is packed with its stamp in the file only when it has one; the stamp is never in the game\'s own orlis.json', async () => {
  const g = newGame({ name: 'Star Catch', idea: 'Catch stars' });
  assert.ok(!('made' in JSON.parse(g.files['orlis.json'])));
  const now = { game: g.files['game.js'], manifest: g.files['orlis.json'] };
  const plain = await readOrlis((await pack(now)).bytes);
  assert.ok(!('made' in JSON.parse(new TextDecoder().decode(plain['manifest.json']))));
  const stamped = await readOrlis((await pack({ ...now, made: { id: 'm1', stamp: STAMP('a') } })).bytes);
  assert.deepEqual(JSON.parse(new TextDecoder().decode(stamped['manifest.json'])).made, { id: 'm1', stamp: STAMP('a') });
});

/* ---------- games made from pictures (kept here and on the server) ---------- */

test('a copy of a made game kept on this TV is a game only if it carries this server\'s stamp (or is one just made here, waiting to go up)', () => {
  const base = { id: 'c1', name: 'Apples', picks: {}, desc: {} };
  assert.equal(ours({ ...base, stamp: STAMP('a'), server: 'srv-1' }, 'srv-1'), true);
  assert.equal(ours({ ...base }, 'srv-1'), false, 'pasted in: no stamp');
  assert.equal(ours({ ...base, stamp: 'nope', server: 'srv-1' }, 'srv-1'), false);
  assert.equal(ours({ ...base, stamp: STAMP('a'), server: 'srv-9' }, 'srv-1'), false, 'another family\'s server');
  assert.equal(ours({ ...base, id: 'local-x1', pending: true }, 'srv-1'), true, 'made in this app, not sent yet');
  assert.equal(ours({ ...base, id: 'c2', pending: true }, 'srv-1'), false, 'a "pending" flag on a game that is not a local one means nothing');
  forget();
  account.state = { token: 't', server: { url: 'http://x', id: 'srv-1' }, account: { id: 'a', role: 'player' }, household: { id: 'h-test', name: 'T' }, profiles: [] };
  localStorage.setItem('orlis.creations:h-test', JSON.stringify([{ ...base, stamp: STAMP('a'), server: 'srv-1' }, { ...base, id: 'c3' }, { ...base, id: 'c4', stamp: STAMP('a'), server: 'srv-9' }]));
  creations.reset();
  assert.deepEqual(creations.items.map(c => c.id), ['c1'], 'only the stamped one is listed from the copy kept here');
  creations.reset(); account.state = null;
});

/* ---------- the Library, and the sandbox for everything that is not built in ---------- */

test('a downloaded game kept for another server is not started or listed; one from this server, or from before records noted it, is', () => {
  assert.equal(fromHere({ id: 'a', server: 'srv-1' }, 'srv-1'), true);
  assert.equal(fromHere({ id: 'a', server: 'srv-2' }, 'srv-1'), false);
  assert.equal(fromHere({ id: 'a' }, 'srv-1'), true, 'kept before records noted their server: it came from this one');
  assert.equal(fromHere({ id: 'a', server: 'srv-2' }, null), true, 'not signed in: nothing to compare');
});

const walk = (dir, out = []) => { let names = []; try { names = readdirSync(dir); } catch { return out; } for (const n of names){ const p = join(dir, n); let st; try { st = statSync(p); } catch { continue; } if (st.isDirectory()) walk(p, out); else if (/\.m?js$/.test(n)) out.push(p); } return out; };
const code = (p) => readFileSync(p, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
/* (not the scratch game orlis-package.test.mjs makes for a moment in src/games/stray-*: the test files run side by side, and it may be gone before it is read) */
const FILES = walk(SRC).filter(p => !/\.gen\.js$/.test(p) && !/[\\/]games[\\/]stray-[^\\/]+[\\/]/.test(p));
const rel = (p) => relative(SRC, p);

test('no code from outside runs anywhere but in the sandbox: nothing in the app builds frames, scripts or code from text except sandbox.js (and own-games.js, for our own signed games)', () => {
  for (const p of FILES){
    const name = rel(p), c = name === 'services/own-games.js' ? code(p).replace('new Function(', '') : code(p);      /* (its one place: the next test) */
    if (name === 'services/sandbox.js') continue;
    assert.ok(!/\bsrcdoc\b/.test(c), `${name}: no frames of its own`);
    assert.ok(!/\beval\s*\(/.test(c) && !/\bnew\s+Function\b/.test(c) && !/\bFunction\s*\(\s*['"`]/.test(c), `${name}: no code made from text`);
    assert.ok(!/document\.write\s*\(/.test(c), `${name}: no document.write`);
    assert.ok(!/createElement\(\s*['"`](script|iframe|object|embed)['"`]/.test(c), `${name}: no script or frame elements`);
    assert.ok(!/importScripts\s*\(/.test(c), `${name}: no importScripts`);
    /* (the 3D look test bench and the speed checks import the app's own files by name; nothing there takes a path from a game or a file) */
  }
});

test('our own games play in the page only from a list signed with the update key, and only the very file it names (0300)', () => {
  const own = code(new URL('../src/services/own-games.js', import.meta.url).pathname);
  assert.equal((own.match(/new Function\(/g) || []).length, 1, 'one place starts one');
  assert.match(own, /if \(!text \|\| [^\n]*!\(await io\.signed\(text, sig\)\)\) return null;\s*await dress\(JSON\.parse\(text\), true\);\s*const came = take\(rec\);/, 'a list is checked before it is taken');
  assert.equal((own.match(/\btake\(/g) || []).length, 3, 'and taken nowhere else but from this PC as the app starts');
  assert.match(own, /if \(await sha256\(bytes\) === sha\) return bytes;/, 'a file is read only when it is the one listed');
  assert.match(own, /download\(path, f\.sha256[^\n]*\n\s*const script = [^\n]*await get\([^\n]*, g\)/, 'the script with the hash the list gives');
  assert.match(own, /signed: \(text, signature\) => window\.__TAURI__\.core\.invoke\('signed'/, 'the Rust side checks, with the key built into the app');
  assert.match(readFileSync(new URL('../client/src-tauri/src/signed.rs', import.meta.url), 'utf8'), /pub fn signed\([^)]*\) -> bool \{ genuine\(/);
});

test('the sandbox is sealed: scripts only, an empty origin, nothing to load or connect to, no storage or app', () => {
  const sb = code(new URL('../src/services/sandbox.js', import.meta.url).pathname);
  assert.ok(sb.includes("f.setAttribute('sandbox', 'allow-scripts')"));
  assert.ok(!/allow-same-origin|allow-top-navigation|allow-popups|allow-forms|allow-modals|allow-downloads/.test(sb));
  assert.match(sb, /default-src 'none'/);
  assert.ok(!/connect-src|frame-src|form-action/.test(sb.replace(/default-src 'none'/, '')), 'the policy only ever narrows from nothing: the only things let in are inline scripts and data/blob pictures and sound');
  assert.ok(sb.includes('e.source === f.contentWindow'), 'only the game\'s own frame is listened to');
});

test('every non-built-in game is started by sandboxed() and nothing else: Store, preview, draft, testing and a game being made', () => {
  const lib = code(new URL('../src/services/library.js', import.meta.url).pathname);
  assert.equal((lib.match(/sandboxed\(/g) || []).length, 1, 'one place starts a game');
  const start = lib.slice(lib.indexOf('async function start('), lib.indexOf('export const BUILT_IN'));
  assert.ok(start.includes('await sandboxed(rec)'));
  /* every way in goes through start() (or the io.start that is start) */
  const body = (from, to) => lib.slice(lib.indexOf(from), lib.indexOf(to));
  assert.match(lib, /const io = \{\s*fetchRec, start,/, 'io.start is start, io.fetchRec is fetchRec');
  assert.ok(body('async install(', 'autoUpdate(').includes('await io.start(rec)'));
  assert.ok(body('autoUpdate(', 'roundEnded(').includes('io.start(rec)'));
  assert.ok(body('async load()', 'async install(').includes('start(rec)'));
  assert.ok(body('async preview(', 'async source(').includes('start(await fetchRec(entry))'));
  assert.ok(body('tryOut(', 'async remove(').includes('start({'));
  /* ...and what is started comes from the family's server (fetchRec checks the hash it listed) or from a game being made in Create */
  assert.ok(lib.includes('await sha256(bytes) !== entry.sha256'));
  /* only the library puts a game into the list of games, and never a built-in over a built-in */
  for (const p of FILES){
    const name = rel(p), c = code(p);
    if (['services/library.js', 'services/own-games.js', 'games/index.js'].includes(name)) continue;
    assert.ok(!/\bGAMES\s*\.\s*(push|unshift|splice)\s*\(/.test(c) && !/\bGAMES\s*\[[^\]]*\]\s*=[^=]/.test(c), `${name}: does not add to the games`);
  }
  /* the sandbox is only called from the library (and the sandbox's own tests) */
  for (const p of FILES){ const name = rel(p); if (name !== 'services/library.js' && name !== 'services/sandbox.js') assert.ok(!/\bsandboxed\s*\(/.test(code(p)), `${name}: does not start games itself`); }
});

test('there is no "open a game file" in the app: nothing reads a game file the family picked, dropped or was sent', () => {
  for (const p of FILES){
    const c = code(p), name = rel(p);
    assert.ok(!/type\s*=\s*['"]file['"]|\.type\s*=\s*['"]file['"]/.test(c), `${name}: no file picker`);
    assert.ok(!/showOpenFilePicker|webkitdirectory|dataTransfer\.files|ondrop|addEventListener\(\s*['"]drop['"]/.test(c), `${name}: no dropping files in`);
    assert.ok(!/launchQueue/.test(c), `${name}: the app is not the opener of .orlis files`);
  }
  const conf = readFileSync(new URL('../client/src-tauri/tauri.conf.json', import.meta.url), 'utf8');
  assert.ok(!/fileAssociations|"\.orlis"|orlis-file/.test(conf), 'Windows does not hand .orlis files to the app');
  const lib = code(new URL('../src/services/library.js', import.meta.url).pathname);
  assert.ok(!/readAsArrayBuffer|FileReader|\.files\b/.test(lib));
});

test('the games made from pictures are data run by the app\'s own engine: nothing in it runs text as code', () => {
  for (const p of FILES.filter(p => /^(create|games\/play)\//.test(rel(p)) || /ui\/(create-page|cubo-create|create)\.js$/.test(p))){
    const c = code(p);
    assert.ok(!/\beval\s*\(|\bnew\s+Function\b|\bimport\s*\(/.test(c), `${rel(p)}: no code from text`);
  }
});

test('Windows app: a folder with no stamp is not a game of ours - the Rust side lists and opens only folders with made.json', () => {
  const rs = readFileSync(new URL('../client/src-tauri/src/creating.rs', import.meta.url), 'utf8');
  assert.match(rs, /let Some\(made\) = made_of\(&p\) else \{ continue \};/, 'games_list skips an unstamped folder');
  assert.match(rs, /if made_of\(&dir\)\.is_none\(\)/, 'game_dir (read, write, version, show, open Claude) refuses one');
  assert.ok(!/files\.keys\(\)[\s\S]{0,200}made\.json/.test(rs.slice(rs.indexOf('pub fn game_write'), rs.indexOf('pub fn game_version'))), 'game_write cannot put or change a stamp');
});

/* ---------- the Store, as the app takes it ---------- */

test('a Store game, sealed by the server, still downloads whole: the app reads its parts, and its hash is the one the Store listed', async () => {
  const data = writeServerOrlis({ 'manifest.json': JSON.stringify({ format: 1, kit: 2, id: 'pop-party', name: 'Pop Party', version: '1.1', by: 'Orlis Play', blurb: 'x' }), 'game.js': 'postMessage({ t: "ready" });' });
  const s = await start({ dataDir: mkdtempSync(join(tmpdir(), 'orlis-outside-')), port: 0, discoveryPort: false, starters: [{ name: 'pop-party.orlis', data }], notify: () => {} });
  try {
    const base = `http://127.0.0.1:${s.port}`;
    const me = await fetch(base + '/api/signup', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'a@example.com', password: 'correct horse', name: 'Sam', adult: true }) }).then(r => r.json());
    const auth = { Authorization: `Bearer ${me.token}` };
    const list = (await fetch(base + '/api/store', { headers: auth }).then(r => r.json())).games;
    assert.equal(list.length, 1);
    const bytes = new Uint8Array(await fetch(base + '/api/store/pop-party/file', { headers: auth }).then(r => r.arrayBuffer()));
    assert.equal(await sha256(bytes), list[0].sha256, 'the hash the app checks against is of the file it got');
    const parts = await readOrlis(bytes);
    assert.equal(JSON.parse(new TextDecoder().decode(parts['manifest.json'])).id, 'pop-party');
    assert.equal(new TextDecoder().decode(parts['game.js']), 'postMessage({ t: "ready" });');
    assert.ok(parts['seal.json'], 'carries the server\'s seal, which the sandbox never sees (only game.js is run)');
  } finally { await s.close(); }
});
