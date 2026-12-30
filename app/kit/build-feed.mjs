#!/usr/bin/env node
/* The games feed (the owner, 2026-12-17: "If a game is updated or added, that should be handled within the home screen and not require any
   restart"; 2026-12-30: a game downloads when it is picked, then stays on the TV): every game on Home is packed into a .orlis file, and games.json
   lists them with all Home needs to show them. CI publishes them on GitHub (.github/workflows/games-feed.yml); each family's Orlis Server checks the
   list every few minutes (server/src/games-feed.js) and tells the TVs (app/src/ui/own-games.js).

   A file carries the kit parts its game uses (build-orlis.mjs bundleOwn), so a change to the kit never holds a game back.

   Usage (from app/):
     node kit/build-feed.mjs --out <folder> [--prev <old games.json>] [--version 261217.1845] [--only id,id]
   A game whose code is the same as in --prev keeps its version (and its file is not written again: CI leaves the old one up); a changed or
   new game gets --version (default: when this code was merged, as YYMMDD.HHMM in UTC, which only ever goes up). Writes <out>/<id>.orlis for each new or changed
   game and <out>/games.json:
     { at, games: [{ id, name, version, file, sha256, bytes, code, needs, game }] }
       code: the hash of what the game is, without its version (sourceOf);  needs: the live parts it asks the app for (live.mjs);  game: its catalogue entry */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { bundleOwn } from './build-orlis.mjs';
import { needsOf } from './live.mjs';
import { writeOrlis, readOrlis, manifestOf, sha256, FORMAT } from '../../server/src/orlis-file.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const GAMES = join(root, 'src', 'games');
/* (line ends made one kind first: the Windows build checks the files out with CRLF, and must get the same hashes as CI on Linux) */
const hash = (s) => createHash('sha256').update(String(s).replace(/\r\n/g, '\n')).digest('hex');
/* our own games' messages (src/kit.js OWN_KIT): an app from before them leaves the file alone */
const KIT = 4;
/* what a game is, without its version: its manifest and its code. The app's build notes this for each game built into it (vite.config.js), so a TV
   can tell whether the feed's copy of a built-in game is any different from its own. */
export const sourceOf = (m, code) => hash(JSON.stringify(m) + '\n' + code);

export const stamp = (d = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${String(d.getUTCFullYear()).slice(2)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}.${p(d.getUTCHours())}${p(d.getUTCMinutes())}`;
};

/* when this code was merged. The feed's versions and the app's own note (`at`) both come from it, so a TV can tell which of the two is newer */
export const mergedAt = () => { try { return stamp(new Date(1000 * execSync('git log -1 --format=%ct', { cwd: root, stdio: ['ignore', 'pipe', 'ignore'] }))); } catch { return stamp(); } };

/* the games on Home: id -> its game file, for the ones listed in GAMES in src/games/index.js (read as text: the games need a browser). A game in LABS, or
   in a folder no list names, is never sent out: an unfinished game stays in LABS until the owner promotes it. */
export function homeGames(src = readFileSync(join(GAMES, 'index.js'), 'utf8')){
  const file = new Map([...src.matchAll(/'([a-z0-9-]+)':\s*\(\)\s*=>\s*import\('\.\/([^']+)'\)/g)].map(m => [m[1], m[2]]));
  const list = (src.match(/export const GAMES\s*=\s*\[([^\]]*)\]/) || [])[1] || '';
  return new Map([...list.matchAll(/'([a-z0-9-]+)'/g)].filter(m => file.has(m[1])).map(m => [m[1], file.get(m[1])]));
}

/* one game on Home, packed: { id, manifest, code, needs, game } */
export async function packGame(id, file = homeGames().get(id)){
  const meta = JSON.parse(readFileSync(join(GAMES, file.split('/')[0], 'orlis.json'), 'utf8')), game = CATALOGUE()[id];
  const code = await bundleOwn(join(GAMES, file)), needs = needsOf(code);
  return { id, code, needs, game, manifest: { by: 'Orlis Play', ...meta, format: FORMAT, kit: KIT, id, name: game.name, moods: game.moods } };
}
const CATALOGUE = () => JSON.parse(readFileSync(join(GAMES, 'catalogue.gen.json'), 'utf8'));

/* For the app's build: { at, codes: { id: source } } for every game on Home (the built-in games a feed copy may stand in for) */
export async function builtInSources(){
  return { at: mergedAt(), codes: Object.fromEntries(await Promise.all([...homeGames()].map(async ([id, file]) => { const r = await packGame(id, file); return [id, sourceOf(r.manifest, r.code)]; }))) };
}

export async function buildFeed({ out, prev = null, version = mergedAt(), only = null, log = console.log }){
  mkdirSync(out, { recursive: true });
  const before = new Map((prev && Array.isArray(prev.games) ? prev.games : []).map(g => [g.id, g]));
  const games = [], written = [];
  for (const [id, path] of homeGames()){
    if (only && !only.includes(id)) continue;
    const r = await packGame(id, path);
    const code = sourceOf(r.manifest, r.code);
    const old = before.get(id);
    if (old && old.code === code){ games.push({ ...old, needs: r.needs, game: r.game }); continue; }          /* (unchanged: the same version and file as before) */
    const v = old && !newer(version, old.version) ? bump(old.version) : version;
    const file = writeOrlis({ 'manifest.json': JSON.stringify({ ...r.manifest, version: v }, null, 2), 'game.js': r.code });
    manifestOf(readOrlis(file));                                            /* (it reads back, or this throws) */
    const name = `${id}-${v}.orlis`;
    writeFileSync(join(out, name), file);
    written.push(name);
    games.push({ id, name: r.manifest.name, version: v, file: name, sha256: sha256(file), bytes: file.length, code, needs: r.needs, game: r.game });
  }
  const feed = { at: new Date().toISOString(), games };
  writeFileSync(join(out, 'games.json'), JSON.stringify(feed, null, 1));
  for (const g of games) log(`${written.includes(g.file) ? 'new ' : 'same'} ${g.id.padEnd(22)} ${g.version}`);
  return { feed, written };
}
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const bump = (v) => { const p = String(v).split('.').map(Number); p[2] = (p[2] || 0) + 1; return p.slice(0, 3).join('.'); };

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])){
  const arg = (k, d = null) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
  const out = resolve(arg('out', 'dist-feed')), prevFile = arg('prev');
  const prev = prevFile && existsSync(prevFile) ? JSON.parse(readFileSync(prevFile, 'utf8')) : null;
  await buildFeed({ out, prev, version: arg('version', mergedAt()), only: arg('only') ? arg('only').split(',') : null });
}
