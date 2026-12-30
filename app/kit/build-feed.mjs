#!/usr/bin/env node
/* The games feed (the owner, 2026-12-17: "If a game is updated or added, that should be handled within the home screen and not require any
   restart"): every game that can be packed for the shared kit library (kit 3: it imports only the kit and its own folder) is packed into a
   .orlis file, and games.json lists them. CI publishes them on GitHub (.github/workflows/games-feed.yml); each family's Orlis Server checks the
   list every few minutes (server/src/games-feed.js), takes what is new or changed into its Store, and tells the TVs, which download it in the
   background and show it on Home with no restart (app/src/services/live-games.js).

   Usage (from app/):
     node kit/build-feed.mjs --out <folder> [--prev <old games.json>] [--version 261217.1845] [--only id,id]
   A game whose code is the same as in --prev keeps its version (and its file is not written again: CI leaves the old one up); a changed or
   new game gets --version (default: when this code was merged, as YYMMDD.HHMM in UTC, which only ever goes up). Writes <out>/<id>.orlis for each new or changed
   game and <out>/games.json:
     { at, games: [{ id, name, version, file, sha256, bytes, code }] }        code: the hash of what the game is, without its version (sourceOf;
                                                                               also in each file's manifest as `source`, beside `lib`, the kit library's hash)
   Games that cannot be packed this way yet (3D, or reaching into the app outside the kit) are listed with why, and left out. */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { bundleShared, bundleFull, bundleLib, KIT } from './build-orlis.mjs';
import { saysOf } from '../tools/build-catalogue.mjs';
import { writeOrlis, readOrlis, manifestOf, sha256, FORMAT } from '../../server/src/orlis-file.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAMES = join(root, 'src', 'games');
/* (line ends made one kind first: the Windows build checks the files out with CRLF, and must get the same hashes as CI on Linux) */
const hash = (s) => createHash('sha256').update(String(s).replace(/\r\n/g, '\n')).digest('hex');
/* the shared kit library this app is built with (kit/runtime/lib.js): a packed game runs only beside the very library it was packed for */
let libOnce = null;
export const libHash = () => (libOnce ||= bundleLib().then(hash));
/* what a game is, without its version: its manifest (with `lib`) and its code. The app's build notes this for each game built into it
   (vite.config.js), so a TV can tell whether the feed's copy of a built-in game is any different from its own. */
export const sourceOf = (manifest, code) => { const { version, source, ...m } = manifest; return hash(JSON.stringify(m) + '\n' + code); };

export const stamp = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${String(d.getUTCFullYear()).slice(2)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}.${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
};

/* when this code was merged. The feed's versions and the app's own note (`at`) both come from it, so a TV can tell which of the two is newer */
export const mergedAt = () => { try { return stamp(new Date(1000 * execSync('git log -1 --format=%ct', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }))); } catch { return stamp(); } };

/* the games with a folder of their own: game.js and orlis.json */
export const gameFolders = () => readdirSync(GAMES, { withFileTypes: true })
  .filter(d => d.isDirectory() && existsSync(join(GAMES, d.name, 'game.js')) && existsSync(join(GAMES, d.name, 'orlis.json'))).map(d => d.name).sort();

/* the games on Home: the ones listed in GAMES in src/games/index.js (read as text: the games need a browser). A game in LABS, or in a folder
   no list names, is never sent out: an unfinished game stays in LABS until the owner promotes it. */
export function homeGameIds(src = readFileSync(join(GAMES, 'index.js'), 'utf8')){
  const folder = new Map([...src.matchAll(/'([a-z0-9-]+)':\s*\(\)\s*=>\s*import\('\.\/([a-z0-9-]+)\/game\.js'\)/g)].map(m => [m[1], m[2]]));
  const list = (src.match(/export const GAMES\s*=\s*\[([^\]]*)\]/) || [])[1] || '';
  return new Set([...list.matchAll(/'([a-z0-9-]+)'/g)].map(m => folder.get(m[1])).filter(Boolean));
}

/* one game, packed: { id, manifest, code } or { id, skip } */
export async function packGame(id){
  const meta = saysOf(id);
  if (meta.id && meta.id !== id) return { id, skip: `its orlis.json says it is "${meta.id}"` };
  let { code, strays } = await bundleShared(join(GAMES, id, 'game.js')), kit = KIT, gl = false;
  /* a 3D game (it uses the 3D kit or three.js, 2026-12-17): packed with its own copy of everything it uses (kit 2), three.js and the 3D kit
     among them, as the shared library holds only the 2D kit; it runs in the sealed worker on WebGL (an OffscreenCanvas), the app handing it
     its pictures, models and fonts (services/sandbox.js). `gl` says it needs WebGL there: without it the built-in copy plays. */
  if (strays.some(s => s === 'three' || s === 'cannon-es' || s.endsWith('/kit/3d.js'))){ ({ code, kit } = await bundleFull(join(GAMES, id, 'game.js'))); strays = []; gl = true; }
  if (strays.length) return { id, skip: `reaches outside its folder and the kit: ${strays.slice(0, 3).map(s => s.replace(root + '/', '')).join(', ')}` };
  const manifest = {
    format: FORMAT, kit, id, name: String(meta.name || id).slice(0, 40), by: 'Orlis Play', lib: await libHash(),
    ...(meta.blurb ? { blurb: meta.blurb } : {}), ...(meta.about ? { about: meta.about } : {}), ...(meta.players ? { players: meta.players } : {}),
    ...(meta.uses ? { uses: meta.uses } : {}), ...(meta.ages ? { ages: meta.ages } : {}), ...(meta.moods ? { moods: meta.moods } : {}),
    ...(meta.tags ? { tags: meta.tags } : {}), ...(meta.howto ? { howto: meta.howto } : {}), ...(meta.icon ? { icon: meta.icon } : {}),
    ...(meta.cover ? { cover: meta.cover } : {}), ...(gl ? { gl: true } : {})
  };
  return { id, manifest, code };
}

/* For the app's build: { at, lib, codes: { id: source } } for every game that packs (the built-in games a feed copy may stand in for) */
export async function builtInSources(){
  const codes = {};
  for (const id of gameFolders()){
    try { const r = await packGame(id); if (!r.skip) codes[id] = sourceOf(r.manifest, r.code); } catch {}
  }
  return { at: mergedAt(), lib: await libHash(), codes };
}

export async function buildFeed({ out, prev = null, version = mergedAt(), only = null, log = console.log }){
  mkdirSync(out, { recursive: true });
  const before = new Map((prev && Array.isArray(prev.games) ? prev.games : []).map(g => [g.id, g]));
  const games = [], skipped = [], written = [];
  const home = homeGameIds();
  for (const id of gameFolders().filter(id => !only || only.includes(id))){
    if (!home.has(id)){ skipped.push({ id, skip: 'not on Home (in LABS, or listed nowhere)' }); continue; }
    let r;
    try { r = await packGame(id); } catch (e){ r = { id, skip: 'did not build: ' + String(e.message || e).split('\n')[0] }; }
    if (r.skip){ skipped.push(r); continue; }
    const code = sourceOf(r.manifest, r.code);
    const old = before.get(id);
    if (old && old.code === code){ games.push(old); continue; }          /* (unchanged: the same version and file as before) */
    const v = old && !newer(version, old.version) ? bump(old.version) : version;
    const file = writeOrlis({ 'manifest.json': JSON.stringify({ ...r.manifest, version: v, source: code }, null, 2), 'game.js': r.code });
    manifestOf(readOrlis(file));                                            /* (it reads back, or this throws) */
    const name = `${id}-${v}.orlis`;
    writeFileSync(join(out, name), file);
    written.push(name);
    games.push({ id, name: r.manifest.name, version: v, file: name, sha256: sha256(file), bytes: file.length, code });
  }
  const feed = { at: new Date().toISOString(), games };
  writeFileSync(join(out, 'games.json'), JSON.stringify(feed, null, 1));
  for (const g of games) log(`${written.includes(g.file) ? 'new ' : 'same'} ${g.id.padEnd(22)} ${g.version}`);
  for (const s of skipped) log(`skip ${s.id.padEnd(22)} ${s.skip}`);
  return { feed, written, skipped };
}
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const bump = (v) => { const p = String(v).split('.').map(Number); p[2] = (p[2] || 0) + 1; return p.slice(0, 3).join('.'); };

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])){
  const arg = (k, d = null) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const out = resolve(arg('out', 'dist-feed')), prevFile = arg('prev');
  const prev = prevFile && existsSync(prevFile) ? JSON.parse(readFileSync(prevFile, 'utf8')) : null;
  await buildFeed({ out, prev, version: arg('version', mergedAt()), only: arg('only') ? arg('only').split(',') : null });
}
