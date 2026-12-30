/* The fences between games, and between a game and everything else (test/game-imports.test.mjs; the owner, 2026-12-13).
   Plain Node. `node test/harness/fences.mjs --write` rewrites test/fences-known.json to the older reaches still there (use it only to shrink the list). */
import { readFileSync, readdirSync, existsSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const APP = fileURLToPath(new URL('../..', import.meta.url));
const SRC = path.join(APP, 'src'), KIT = path.join(APP, 'kit'), GAMES = path.join(SRC, 'games'), CATALOGUE = path.join(GAMES, 'index.js');
const rel = (f) => path.relative(APP, f).split(path.sep).join('/');

/* a file without its comments */
const codeOf = (file) => readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
/* The relative imports of a file (static, re-exports and dynamic with a plain string), resolved to absolute paths. */
export function importsOf(file){
  const code = codeOf(file);
  const out = [];
  for (const m of code.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"](\.{1,2}\/[^'"]+)['"]/g)) out.push(path.resolve(path.dirname(file), m[1]));
  return out;
}
export const jsIn = (dir) => readdirSync(dir, { recursive: true }).map(f => path.join(dir, String(f))).filter(f => /\.m?js$/.test(f) && statSync(f).isFile());
/* a game's folder: app/src/games/<id>/ with a game.js */
export const gameFolders = () => readdirSync(GAMES).map(d => path.join(GAMES, d)).filter(d => statSync(d).isDirectory() && existsSync(path.join(d, 'game.js')));
const folderIn = (folders, f) => folders.find(d => f.startsWith(d + path.sep));

/* "<file> -> <file in a game's folder>" for every import from outside a game's folder into one (the catalogue excepted) */
export function reachesIntoGames(){
  const folders = gameFolders(), out = new Set();
  for (const f of [...jsIn(SRC), ...jsIn(KIT)]){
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

/* The toolbox: what games and the UI are both built from (the kit, the drawing kits, tracking, sound, the shared files beside the games). It knows no
   part of the UI, so a UI part can change without a game noticing. */
const TOOLBOX = /^(kit\/|src\/(kit2d|kit3d|tracking|audio|stage|toolbox)\/|src\/games\/((types|play|assets|labs)\/|[^/]+\.js$)|src\/(math|kit|flags|old-names)\.js$)/;
export function toolboxReaches(){
  const ok = (f) => TOOLBOX.test(f), out = [];
  for (const f of [...jsIn(SRC), ...jsIn(KIT)].filter(f => f.endsWith('.js') && f !== CATALOGUE && !f.includes('.gen.') && ok(rel(f)))) for (const to of importsOf(f)) if (/\.m?js$/.test(to) && !ok(rel(to))) out.push(`${rel(f)} -> ${rel(to)}`);
  return out;
}

/* The UI's parts (0305): each folder in src/ui/ is one, and the files straight in src/ui/ are the main menu until it has its folder. Only the director (main.js) uses a part;
   a part opens another through services/doors.js. */
const partOf = (f) => /^src\/ui\/(?:([^/]+)\/)?/.exec(f)?.[1] || (f.startsWith('src/ui/') ? 'menu' : null);
export const partReaches = () => jsIn(SRC).filter(f => rel(f) !== 'src/main.js').flatMap(f => importsOf(f).filter(to => partOf(rel(to)) && partOf(rel(to)) !== partOf(rel(f))).map(to => `${rel(f)} -> ${rel(to)}`));

/* What a game's code uses of the page itself: storage, the internet, listeners on the page, its address and its elements. A game draws on the canvas it is
   given and hears its player through the kit, so nothing it does outlives its round. (A canvas of its own to paint on is fine.) */
const PAGE = /(?<![.\w$'-])(localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|EventSource|navigator|location|history|globalThis|window(?!\()|addEventListener|removeEventListener|setInterval|document(?=\.(?!createElement\b)))\b(?!\s*:|-)/g;
export function pageUses(){
  const out = new Set();
  for (const dir of gameFolders()) for (const f of jsIn(dir)) for (const m of codeOf(f).matchAll(PAGE)) out.add(`${rel(f)}: ${m[1]}`);
  return [...out].sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('--write')){
  const file = path.join(APP, 'test', 'fences-known.json');
  const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null;
  const now = { reaches: reachesIntoGames(), flatFiles: flatFiles(), pageUses: pageUses() };
  /* (only ever shrinks: a line not already known is never added here; the test names it instead) */
  const keep = Object.fromEntries(Object.entries(now).map(([k, v]) => [k, v.filter(x => !old || old[k].includes(x))]));
  writeFileSync(file, JSON.stringify({ about: 'What the fences still let through from before them (test/game-imports.test.mjs). This list may only shrink.', ...keep }, null, 1) + '\n');
  console.log(Object.entries(keep).map(([k, v]) => `${v.length} ${k}`).join(', '));
}
