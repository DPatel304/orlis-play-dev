/* The fences between games, and between a game and everything else (test/game-imports.test.mjs; the owner, 2026-12-13).
   Plain Node. `node test/harness/fences.mjs --write` rewrites test/fences-known.json to the older reaches still there (use it only to shrink the list). */
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const APP = fileURLToPath(new URL('../..', import.meta.url));
const SRC = path.join(APP, 'src'), GAMES = path.join(SRC, 'games'), CATALOGUE = path.join(GAMES, 'index.js');
const rel = (f) => path.relative(APP, f).split(path.sep).join('/');

function importsOf(file){
  const code = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  const out = [];
  for (const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.{1,2}\/[^'"]+)['"]/g)) out.push(path.resolve(path.dirname(file), m[1]));
  return out;
}
const jsIn = (dir) => readdirSync(dir, { recursive: true }).map(f => path.join(dir, String(f))).filter(f => /\.m?js$/.test(f) && statSync(f).isFile());
/* a game's folder: app/src/games/<id>/ with a game.js */
export const gameFolders = () => readdirSync(GAMES).map(d => path.join(GAMES, d)).filter(d => statSync(d).isDirectory() && existsSync(path.join(d, 'game.js')));
const folderIn = (folders, f) => folders.find(d => f.startsWith(d + path.sep));

/* "<file> -> <file in a game's folder>" for every import from outside a game's folder into one (the catalogue excepted) */
export function reachesIntoGames(){
  const folders = gameFolders(), out = new Set();
  for (const f of jsIn(SRC)){
    if (f === CATALOGUE || folderIn(folders, f)) continue;
    for (const to of importsOf(f)) if (folderIn(folders, to)) out.add(`${rel(f)} -> ${rel(to)}`);
  }
  return [...out].sort();
}
/* imports from one game's folder into another's */
export function crossGame(){
  const folders = gameFolders(), out = [];
  for (const dir of folders) for (const f of jsIn(dir)) for (const to of importsOf(f)){
    const d = folderIn(folders, to);
    if (d && d !== dir) out.push(`${rel(f)} -> ${rel(to)}`);
  }
  return out;
}
/* the .js files directly in app/src/games/ (older games and shared helpers from before 0140) */
export const flatFiles = () => readdirSync(GAMES).filter(f => f.endsWith('.js') && statSync(path.join(GAMES, f)).isFile()).sort();

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--write')){
  const file = path.join(APP, 'test', 'fences-known.json');
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const now = { reaches: reachesIntoGames(), flatFiles: flatFiles() };
  /* (only ever shrinks: a line not already known is never added here; the test names it instead) */
  const keep = old ? { reaches: now.reaches.filter(x => old.reaches.includes(x)), flatFiles: now.flatFiles.filter(x => old.flatFiles.includes(x)) } : now;
  writeFileSync(file, JSON.stringify({ about: 'Older reaches into game folders and older flat game files (test/game-imports.test.mjs). This list may only shrink.', ...keep }, null, 1) + '\n');
  console.log(`${keep.reaches.length} reaches, ${keep.flatFiles.length} flat files`);
}
