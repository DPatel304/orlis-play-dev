/* Orlis Play's own games, downloaded when picked (the owner, 2026-12-30: "when they select a game, it downloads in real time while it is loading";
   "once a user downloads a game once, it stays stored locally").

   Home shows every game from one signed list (app/kit/build-feed.mjs makes it, the family's server passes it on). Picking a game asks here for its code
   (games/index.js loadGame, behind the loading window): from this PC if it has been played before, else from the family's server, checked against the list
   and kept. A newer version is fetched in the background and plays from the next round on.

   These games play in the page, exactly as a built-in one does, so only a list signed with Orlis Play's update key is taken (the app's Rust side checks
   it: web.rs signed), and only a file that matches it. Everyone else's games stay in the sandbox (library.js). A game brings the kit parts it was made
   with and asks the app only for the live ones (kit/live.mjs), so a change to the kit never holds one back.

   The songs, pictures and models it is played with come with it, but for those already here: each is stored once, however many games use it (0304).

   A game built into the app plays from there, unless a newer one has come. In development, your own folder's games always play. */
import BUILT from 'virtual:orlis-built-in';
import PARTS from 'virtual:orlis-live';
import { GAMES, LABS, SOURCES, byId, listed } from '../games/index.js';
import { account } from './account.js';
import { give, inApp } from './game-files.js';
import { coversFrom } from '../toolbox/covers.js';
import { readOrlis, sha256 } from '../toolbox/orlis-file.js';
import { newer } from './store.js';

/* what is kept: info (small, all read at the start: { id, version, code (its hash), needs, files, used (last played), bytes } a game, and the list), each game's
   script by itself, and each file by its hash */
const LIST = '.list', COVERS = '.covers', STORES = ['info', 'script', 'file'];
let opened = null;
const db = () => (opened ||= new Promise((ok, no) => {
  const r = indexedDB.open('orlis-own-games', 2);
  r.onupgradeneeded = () => { for (const s of STORES) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s, { keyPath: 'id' }); };
  r.onsuccess = () => ok(r.result); r.onerror = () => { opened = null; no(r.error); };
}));
const tx = async (mode, fn) => { const t = (await db()).transaction(STORES, mode), r = fn(...STORES.map(s => t.objectStore(s))); return new Promise((ok, no) => { t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };

/* what reaches outside (a test swaps these) */
export const io = {
  built: BUILT,
  all: () => tx('readonly', (info) => info.getAll()),
  script: (id) => tx('readonly', (_, script) => script.get(id)).then(r => r?.script),
  blob: (sha) => tx('readonly', (_, __, file) => file.get(sha)).then(r => r?.blob),
  put: (info, script, files = new Map()) => tx('readwrite', (a, b, c) => { a.put(info); if (script) b.put({ id: info.id, script }); for (const [id, blob] of files) c.put({ id, blob }); }),
  drop: (id, shas) => tx('readwrite', (a, b, c) => { a.delete(id); b.delete(id); for (const sha of shas) c.delete(sha); }),
  list: () => account.call('GET', '/api/own-games'),
  signed: (text, signature) => window.__TAURI__.core.invoke('signed', { text, signature }),
  disk: async () => window.__TAURI__.core.invoke('disk'),      /* [its size, what is free], in bytes; null: it does not say */
  get: (path) => { const s = account.state; return fetch(s.server.url.replace(/\/$/, '') + path, { headers: { Authorization: `Bearer ${s.token}` }, signal: AbortSignal.timeout(60000) }); },
  wait: (ms) => new Promise(r => setTimeout(r, ms))
};

let list = new Map(), files = {}, said = '';            /* the signed list: its games by id, its files by name; and as it came */
let covers = [], dressed = true;            /* the covers and moving previews here, of those this app does not carry; is every game's tile among them? */
const here = new Map(), running = new Map();  /* on this PC: id -> its info;  started: 'id version' -> the game */

/* newer than the copy built into this app (or put back to an older version: "hold", kit/build-feed.mjs)? */
const beats = (g) => !!g && !io.built.dev && g.code !== io.built.codes[g.id] && (io.built.held?.includes(g.id) || newer(g.version, io.built.at));
/* the files a game is played with that the app does not carry: [{ name, sha256, bytes, song }] */
const filesOf = (names = []) => names.filter(n => files[n] && !inApp(n)).map(name => ({ name, ...files[name] }));
/* the hashes of every file kept (but for one game's) */
const kept = (but) => new Set([{ id: COVERS, files: covers }, ...here.values()].filter(r => r.id !== but).flatMap(r => (r.files || []).map(f => f.sha256)));
/* is some of its music or art not here, though the game itself is (they changed, or came with the app once)? */
const lacks = (g, have) => !!g && g.version === have.version && filesOf(g.files).some(f => !have.files?.some(h => h.sha256 === f.sha256));
/* does it play with nothing to download? */
export const isHere = (id) => !!SOURCES[id] || here.has(id);

/* The list, taken: every game on it is on Home, as it says of itself; one no longer on it goes. */
function take(rec){
  said = JSON.stringify(rec);
  const all = JSON.parse(rec.list);
  files = all.files || {};
  list = new Map(all.games.filter(g => !rec.out.includes(g.id)).map(g => [g.id, g]));
  const came = [];
  for (const g of list.values()){
    if (SOURCES[g.id] && !beats(g)) continue;
    const e = Object.assign(byId(g.id) || { id: g.id }, g.game), lab = LABS.indexOf(e);
    if (lab >= 0) LABS.splice(lab, 1);
    listed(g.game);
    if (!GAMES.includes(e)){ GAMES.unshift(e); came.push(e.name); }
  }
  for (let i = GAMES.length; i--;){ const g = GAMES[i]; if (!g.create && !SOURCES[g.id] && !list.has(g.id)) GAMES.splice(i, 1); }
  return came;
}

/* The tiles of the listed games this app does not carry, given to Home before the games are on it. ask: the server for those not here; one that does not come is tried again
   with the next look, and until then Home draws the game a cover. A game's wide scene and moving preview wait until they are wanted (cover, below). */
const onTile = (name) => name.startsWith('cover/') && !name.endsWith('-wide');
async function dress({ games, files: all = {} }, ask){
  const had = covers, shas = kept(), fresh = new Map(); let got = [];
  dressed = true;
  for (const f of games.flatMap(g => g.covers || []).filter(n => all[n] && !inApp(n)).map(name => ({ name, ...all[name] }))) try {
    if (!onTile(f.name)){ if (shas.has(f.sha256)) got.push(f); continue; }
    let blob = shas.has(f.sha256) && await io.blob(f.sha256);
    if (!blob && ask) fresh.set(f.sha256, blob = new Blob([await download(`/api/game-files/${f.sha256}`, f.sha256)]));
    if (!blob){ dressed = false; continue; }
    await give(f, async () => blob); got.push(f);
  } catch { dressed = ask = false; }
  covers = got = got.concat(covers.filter(f => !had.includes(f)));      /* (and those wanted meanwhile) */
  if (got.length === had.length && !fresh.size) return;
  const now = kept();
  await io.put({ id: COVERS, files: got }, null, fresh).catch(() => {});
  await io.drop('', had.map(f => f.sha256).filter(sha => !now.has(sha))).catch(() => {});
}

/* A wide scene or a moving preview, wanted now: from this PC, else from the server, and kept. Is it here? One that can't be had is not asked for again for a minute. */
const coming = new Map();
export const cover = async (name) => { if (!coming.has(name) && files[name]) coming.set(name, fetchCover(name)); return !!await coming.get(name); };
coversFrom(cover);
async function fetchCover(name){
  const f = { name, ...files[name] };
  try {
    const old = kept().has(f.sha256) && await io.blob(f.sha256), blob = old || new Blob([await download(`/api/game-files/${f.sha256}`, f.sha256)]);
    await give(f, async () => blob);
    if (!old){ covers = covers.filter(c => c.name !== name).concat(f); await io.put({ id: COVERS, files: covers }, null, new Map([[f.sha256, blob]])).catch(() => {}); }
    return true;
  } catch { io.wait(60000).then(() => coming.delete(name)); return false; }
}

/* As the app starts: what is on this PC, and the last list, so Home is whole with no server in reach. */
export async function loadOwn(){
  const all = await io.all().catch(() => []);
  for (const r of all) if (r.id === COVERS) covers = r.files; else if (r.id !== LIST) here.set(r.id, r);
  const last = all.find(r => r.id === LIST);
  if (last){ await dress(JSON.parse(last.rec.list), false); take(last.rec); }
}

/* Ask the server for the list. If it changed: the names of the games new on Home (maybe none); else null. */
export async function refreshOwn(){
  const { list: text, sig, out = [] } = await io.list(), rec = { list: text, sig, out };
  if (!text || (dressed && JSON.stringify(rec) === said) || !(await io.signed(text, sig))) return null;
  await dress(JSON.parse(text), true);
  const came = take(rec);
  await io.put({ id: LIST, rec }).catch(() => {});
  return came;
}

/* In the background, one at a time: newer versions of the games here, and what is no longer wanted goes. A round being played is not touched. */
export async function updateOwn(){
  for (const [id, have] of here) if (SOURCES[id] ? have.version && !beats(have) : list.size && !list.has(id)) await forget(id);
  for (const g of list.values()){
    const have = here.get(g.id);
    if (have ? newer(g.version, have.version) || lacks(g, have) : SOURCES[g.id] && beats(g)) try {
      await bring(g, undefined, have?.used);      /* (an update is not a play) */
    } catch { /* (the copy here plays on; tried again when the list next changes, or the app next starts) */ }
  }
}

/* A game's code, for a round: the copy on this PC, else the server's. null: the one built into the app. progress(0..1) while it downloads. */
export async function ownGame(id, progress){
  const have = here.get(id), uses = io.built.uses?.[id];
  if (!list.size && (uses || !SOURCES[id]) && !have) await refreshOwn().catch(() => {});      /* (picked before the first list has come) */
  if (SOURCES[id] && !beats(have)){
    /* (built in, but not all its music and art: without the server it plays all the same, plainer) */
    if (filesOf(uses).length) await bring({ id, version: '', needs: [], files: uses }, progress).catch(() => {});
    return null;
  }
  const g = list.get(id);
  if (have && !lacks(g, have)) try { return await again(have); }
  catch { await forget(id); if (SOURCES[id]) return null; }      /* (not whole any more: fetched afresh) */
  if (!g) throw new Error(NO_SERVER);
  try { return await bring(g, progress); }
  catch (e){ if (here.has(id)) return again(have); throw e; }
}
async function again(have){
  const game = running.get(key(have)) || await start(have, await io.script(have.id));
  io.put(Object.assign(have, { used: Date.now() })).catch(() => {});
  return game;
}

const NO_SERVER = 'This game isn\'t on this TV yet, and your Orlis server can\'t be reached. Check the Wi-Fi, or pick a game you\'ve played before.';
/* Downloaded, started and kept: the game (version '': the one in the app, so only its files), with the files of its that are not here yet. */
async function bring(g, progress = () => {}, used = Date.now()){
  const all = filesOf(g.files), had = kept(), lack = all.filter(f => !had.has(f.sha256)), fresh = new Map();
  const total = lack.reduce((n, f) => n + f.bytes, g.version ? g.bytes : 0);
  let done = 0;
  const get = async (path, f) => { const bytes = await download(path, f.sha256, (n) => progress(Math.min(1, (done + n) / total))); done += f.bytes; return bytes; };
  const script = g.version && new TextDecoder().decode((await readOrlis(await get(`/api/store/${g.id}/file`, g)))['game.js']);
  for (const f of lack) fresh.set(f.sha256, new Blob([await get(`/api/game-files/${f.sha256}`, f)]));
  const game = await start({ ...g, files: all }, script, fresh);
  await keep({ ...g, files: all }, script, fresh, used);
  return game;
}
/* A file, whole and the very one listed: a drop-out on the way is tried again, twice. */
async function download(path, sha, progress = () => {}){
  let why;
  for (const pause of [0, 1000, 3000]){
    if (pause) await io.wait(pause);
    try {
      const r = await io.get(path);
      if (!r.ok){ why = 'The download didn\'t work. Try again in a moment.'; continue; }
      const parts = [], reader = r.body.getReader(); let got = 0;
      for (let p; !(p = await reader.read()).done;){ parts.push(p.value); progress(got += p.value.length); }
      const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
      if (await sha256(bytes) === sha) return bytes;
      why = 'The download didn\'t finish. Try again in a moment.';
    } catch { why = NO_SERVER; }
  }
  throw new Error(why);
}

const key = (g) => `${g.id} ${g.version}`;
/* The game, started: its music and art given to the parts that use them, and its script handed the live parts it asks for. */
async function start(g, script, fresh = new Map()){
  await Promise.all((g.files || []).map(f => give(f, async () => fresh.get(f.sha256) || await io.blob(f.sha256) || Promise.reject(new Error('gone')))));
  if (!g.version) return null;
  const parts = {};
  for (const need of g.needs){
    const [part, name] = need.split(' ');
    parts[part] ||= await PARTS[part]?.() || {};
    if (!(name in parts[part])) throw new Error('This game needs the newest Orlis Play. Close Orlis Play and open it again to update.');
  }
  const game = script && new Function('orlis', `${script}\n//# sourceURL=${g.id}.js`)((part, name) => parts[part][name]);
  if (game?.id !== g.id) throw new Error('The game file is damaged.');
  running.set(key(g), game);
  return game;
}

/* Kept on this PC. When its disk is full, the game played longest ago makes room (the owner, 2026-12-30); with no room at all, the game plays this once without being kept. */
async function keep({ id, version, code, needs, files }, script, fresh, used){
  const info = { id, version, code, needs, files, used, bytes: script.length }, was = here.get(id);
  navigator.storage?.persist?.().catch(() => {});      /* (Windows running low on space does not clear them) */
  for (;;) try { await io.put(info, script, fresh); here.set(id, info); break; }
  catch { const old = oldest().find(r => r.id !== id); if (!old) return; await forget(old.id, files); }
  const now = kept();
  await io.drop('', (was?.files || []).map(f => f.sha256).filter(sha => !now.has(sha))).catch(() => {});      /* (what only its last version used) */
  await clearOld();
}
/* the games here that can be downloaded again, the one played longest ago first */
const oldest = () => [...here.values()].filter(r => list.has(r.id) || !r.version).sort((a, b) => a.used - b.used);
/* Old games go (the owner, 2026-12-30: "if their local storage exceeds a certain number AND a game hasn't been played in 6 months, then we delete the local copy.
   They can always redownload it again"): only as many as it takes, and only their files; best scores stay (games/common.js). How much games may take goes by this
   PC's own disk: 2% of it, and no more than a tenth of what they could have (all 500 games come to some 450 MB with music and pictures). */
const mayTake = (disk, kept) => disk ? Math.min(disk[0] * 0.02, (disk[1] + kept) * 0.1) : 250e6;      /* (250 MB where the disk does not say) */
const OLD = 183 * 24 * 60 * 60 * 1000;
async function clearOld(){
  const total = () => { const each = new Map([...here.values()].flatMap(r => [[r.id, r.bytes], ...(r.files || []).map(f => [f.sha256, f.bytes])])); return [...each.values()].reduce((n, b) => n + b, 0); };
  const most = mayTake(await io.disk().catch(() => null), total());
  for (const r of oldest()){
    if (total() <= most || Date.now() - r.used < OLD) return;
    await forget(r.id);
  }
}
/* A game goes, and the files of its that no other game here uses (nor the one coming in: its `files`). */
async function forget(id, coming = []){
  const r = here.get(id), used = kept(id);
  for (const f of coming) used.add(f.sha256);
  here.delete(id);
  await io.drop(id, (r?.files || []).map(f => f.sha256).filter(sha => !used.has(sha))).catch(() => {});
}
