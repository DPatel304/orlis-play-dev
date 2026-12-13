#!/usr/bin/env node
/* What does a change touch? (the safeguards, 2026-12-13: "If I'm editing one game, I don't want to accidentally break another game or the Home Screen")

   Usage: node tools/touches.mjs <base> [head]        prints JSON: { games: [ids], home: bool, kit: bool, shared: bool, files: n }

   games   the games whose own folder (app/src/games/<id>/) or own tests/docs changed
   home    Home and the screens around it (the catalogue, the shell, Home's pages and styles)
   kit     the kit and shared art: app/kit/, kit2d/, kit3d/, the shared asset files, app/art/, app/src/art/, app/public/
   shared  anything else in the app that more than one game can reach (app/src outside a game's folder, the build, packages)
   Used by the Owner OK workflow (labels) and by the Games and Home check (which pictures may change). */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HOME = [/^app\/src\/ui\/(home|menu|all-games|front|backdrop|covers|season-games|bento)[^/]*$/, /^app\/src\/clean-home\.css$/, /^app\/src\/games\/index\.js$/,
  /^app\/src\/main\.js$/, /^app\/index\.html$/, /^app\/src\/style\.css$/, /^app\/src\/clean\.css$/];
const KIT = [/^app\/kit\//, /^app\/src\/kit2d\//, /^app\/src\/kit3d\//, /^app\/src\/kit\.js$/, /^app\/src\/games\/assets\//, /^app\/art\//, /^app\/src\/art\//, /^app\/public\//,
  /^app\/src\/ui\/(cube-kid|playroom|themes?|theme-[^/]*|paper-cut|icons|figure)[^/]*$/];
const SHARED = [/^app\/src\//, /^app\/package(-lock)?\.json$/, /^app\/vite[^/]*\.js$/];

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
      const art = f.match(/^app\/(?:src\/)?art\/.*?([a-z0-9-]+)(?:~\d+)?\.(?:webp|png|jpe?g|svg|glb|gltf)$/);
      if (art) for (const id of gameIds()) if (gameText(id).includes(art[1])) r.games.add(id);
    }
    else if (SHARED.some(x => x.test(f))) r.shared = true;
  }
  return { ...r, games: [...r.games].sort() };
}

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const [base, head = 'HEAD'] = process.argv.slice(2);
  if (!base) { console.error('usage: node tools/touches.mjs <base> [head]'); process.exit(2); }
  const files = execFileSync('git', ['diff', '--name-only', base, head], { encoding: 'utf8' }).trim().split('\n').filter(Boolean);
  console.log(JSON.stringify(classify(files)));
}
