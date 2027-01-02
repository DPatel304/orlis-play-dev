#!/usr/bin/env node
/* What does a change touch? (the safeguards, 2026-12-13: "If I'm editing one game, I don't want to accidentally break another game or the Home Screen")

   Usage: node tools/touches.mjs <base> [head]        prints JSON: { games: [ids], home: bool, kit: bool, shared: bool, files: n }

   games   the games whose own folder (app/src/games/<id>/) or own tests/docs changed
   home    Home and the screens around it (the catalogue, the shell, Home's pages and styles)
   kit     the kit and shared art: app/kit/, kit2d/, kit3d/, toolbox/, the shared asset files, app/art/, app/src/assets/, app/public/
   shared  anything else in the app that more than one game can reach (app/src outside a game's folder, the build, packages)
   With --one-thing it checks instead that the change keeps to one game, or to none (0311): a change to a game's folder that also edits another game's, the UI
   or shared code fails, unless the pull request's description (PR_BODY) has a line "Shared on purpose: <why>". New files break nothing, so they never count.
   With --plan it prints what the checks have to do, for GITHUB_OUTPUT, and with --tests the test files to run (from app/): see only().
   Used by the Owner OK workflow (labels) and by the Games and Home check (which pictures may change). */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HOME = [/^app\/src\/ui\/(home|menu|all-games|front|backdrop|covers|season-games|bento)[^/]*$/, /^app\/src\/clean-home\.css$/, /^app\/src\/games\/index\.js$/,
  /^app\/src\/main\.js$/, /^app\/index\.html$/, /^app\/src\/style\.css$/, /^app\/src\/clean\.css$/];
const KIT = [/^app\/kit\//, /^app\/src\/kit2d\//, /^app\/src\/kit3d\//, /^app\/src\/kit\.js$/, /^app\/src\/games\/assets\//, /^app\/art\//, /^app\/src\/assets\//, /^app\/public\//,
  /^app\/src\/toolbox\//];
const SHARED = [/^app\/src\//, /^app\/package(-lock)?\.json$/, /^app\/vite[^/]*\.js$/];

/* a game's lines in the app's lists: the catalogue, its song and its sounds; and the generated kit guide */
const LISTS = /^app\/src\/(games\/(index\.js|catalogue\.gen\.json)$|audio\/(songs|loudness|sfx-levels|cues|voice)|toolbox\/creator-kit\.gen\.js$)/;

const GAMES_DIR = 'app/src/games';
const gameIds = () => existsSync(GAMES_DIR) ? readdirSync(GAMES_DIR).filter(d => existsSync(`${GAMES_DIR}/${d}/game.js`)) : [];
const texts = new Map();
const gameText = (id) => texts.get(id) ?? texts.set(id, readdirSync(`${GAMES_DIR}/${id}`, { recursive: true }).map(String).filter(f => f.endsWith('.js'))
  .map(f => readFileSync(`${GAMES_DIR}/${id}/${f}`, 'utf8')).join('\n')).get(id);

export function classify(files){
  const r = { games: new Set(), home: false, kit: false, shared: false, files: files.length };
  for (const f of files){
    const g = f.match(/^app\/src\/games\/([^/]+)\//);
    if (g && existsSync(`app/src/games/${g[1]}/game.js`)) { r.games.add(g[1]); continue; }
    const t = (f.match(/^app\/test\/([a-z0-9-]+)[^/]*\.(?:test|node)\.mjs$/) || f.match(/^docs\/([a-z0-9-]+)\//) || [])[1];
    const id = t && t.split('-').map((_, i, a) => a.slice(0, a.length - i).join('-')).find(c => existsSync(`app/src/games/${c}/game.js`));
    if (id) { r.games.add(id); continue; }
    if (HOME.some(x => x.test(f))) r.home = true;
    else if (KIT.some(x => x.test(f))){
      r.kit = true;
      /* shared art: the games that name the picture in their own folder count as touched (so their before-and-after is always shown) */
      const art = f.match(/^app\/(?:src\/assets|art)\/.*?([a-z0-9-]+)(?:~\d+)?\.(?:webp|png|jpe?g|svg|glb|gltf)$/);
      if (art) for (const id of gameIds()) if (gameText(id).includes(art[1])) r.games.add(id);
    }
    else if (SHARED.some(x => x.test(f))) r.shared = true;
  }
  return { ...r, games: [...r.games].sort() };
}

/* What a change mixes: null when it keeps to one game (or touches no game), else the games and the shared files it edits. An edited or deleted shared picture, model or
   sound changes every game that uses it (0314), so it is never one thing: a different look is a new file. */
export function mixed(files){
  const gameOf = (f) => { const id = (f.match(/^app\/src\/games\/([^/]+)\//) || [])[1]; return id && existsSync(`${GAMES_DIR}/${id}/game.js`) ? id : null; };
  const games = [...new Set(files.map(gameOf).filter(Boolean))];
  const shared = files.filter(f => !gameOf(f) && !LISTS.test(f) && [...HOME, ...KIT, ...SHARED].some(x => x.test(f)));
  return games.length > 1 || (games.length && shared.length) || files.some(f => f.startsWith('app/src/assets/')) ? { games, shared } : null;
}
/* The games a change keeps to, when it touches nothing else that runs: their folders, tests, docs and lines in the generated catalogue, and documents. The fences
   (app/test/game-imports.test.mjs) keep every other game out of its reach, so the checks play Home, the screens and these games, and leave out the other games' tests
   and the browser tests of the rest of the app. null: anything else, so everything is checked. Main is checked in full: the games after each merge, the tests each night. */
const QUIET = /^(docs|mockups|trailer|\.claude)\/|^[^/]+\.md$|^app\/src\/games\/catalogue\.gen\.json$|^app\/tools\/[\w-]*video\.(mjs|html)$/;
export function only(files){
  const games = new Set();
  for (const f of files){
    const r = classify([f]);
    if (r.games.length === 1 && !r.kit) games.add(r.games[0]); else if (!QUIET.test(f)) return null;
  }
  return [...games].sort();
}
const TESTS = 'app/test', BROWSER = /URL\('\.\/([\w-]+\.node\.mjs)'|harness\/create-e2e\.mjs/;
export function testFiles(games){
  return readdirSync(TESTS, { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => f.endsWith('.test.mjs')).sort().filter(f => {
    if (!games) return true;
    const text = readFileSync(`${TESTS}/${f}`, 'utf8'), browser = text.match(BROWSER), other = classify([`${TESTS}/${f}`]).games[0];
    if (!browser && !other) return true;
    return games.includes(other) || games.some(id => (text + (browser?.[1] ? readFileSync(`${TESTS}/${browser[1]}`, 'utf8') : '')).includes(id));
  }).map(f => `test/${f}`);
}
export const onPurpose = (body) => /^\s*\**Shared on purpose:\**\s*\S/im.test(body || '');

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const [oneThing, plan, tests] = ['--one-thing', '--plan', '--tests'].map(a => process.argv.includes(a));
  const [base, head = 'HEAD'] = process.argv.slice(2).filter(a => !a.startsWith('--'));
  if (!base) { console.error('usage: node tools/touches.mjs <base> [head] [--one-thing | --plan | --tests]'); process.exit(2); }
  const files = execFileSync('git', ['diff', '--name-only', '--no-renames', ...(oneThing ? ['--diff-filter=MD'] : []), base, head], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  const parts = (n) => JSON.stringify(Array.from({ length: n }, (_, i) => `${i + 1}/${n}`));
  if (plan){ const g = only(files); console.log(`only=${g ? ['pages', ...g] : ''}\nplay=${parts(g ? 1 : 4)}\ntests=${parts(g ? 2 : 5)}`); }
  else if (tests) console.log(testFiles(only(files)).join('\n'));
  else if (!oneThing) console.log(JSON.stringify(classify(files)));
  else {
    const m = mixed(files);
    if (!m) console.log('One thing at a time: yes.');
    else {
      console.log(!m.games.length ? `This change edits files every game shares (a different look is a new file):\n  ${m.shared.join('\n  ')}` : `This change edits ${m.games.length > 1 ? `${m.games.length} games (${m.games.join(', ')})` : m.games[0]}${m.shared.length ? ` and also shared code or the UI:\n  ${m.shared.join('\n  ')}` : ''}`);
      if (onPurpose(process.env.PR_BODY)) console.log('It says it is on purpose, so it may.');
      else { console.log('::error::Split it (the shared change first, then each game), or add a line "Shared on purpose: <why>" to the pull request\'s description.'); process.exit(1); }
    }
  }
}
