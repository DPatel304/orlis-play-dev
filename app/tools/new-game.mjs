#!/usr/bin/env node
/* A new game from the starter: a whole playable game in a folder of its own, with its lesson, results, cover, tests and write-up connected (0311).

   Usage (from app/):  node tools/new-game.mjs <id> "<Name>"        e.g. node tools/new-game.mjs snow-hop "Snow Hop"

   Makes src/games/<id>/ (game.js, cover.js, orlis.json), test/<id>.test.mjs and docs/<id>/README.md out of tools/starter/, puts the game in LABS
   (src/games/index.js: Settings > Testing > Test games), and makes the catalogue and the cover pictures. Then change the game into yours; the steps and the owner's
   rules are in .claude/skills/new-orlis-game/SKILL.md. test/starter-game.test.mjs keeps the starter itself working. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const APP = fileURLToPath(new URL('..', import.meta.url)), at = (...p) => path.join(APP, ...p), read = (f) => fs.readFileSync(f, 'utf8');
const STARTER = at('tools', 'starter');

/* the new game's files: { path from app/: text } */
export function filesFor(id, name){
  const mine = (text) => text.replaceAll('../tools/starter/game/', `../src/games/${id}/`).replaceAll('starter-game', id).replaceAll('Starter Game', name.replaceAll("'", '\u2019'))
    .replaceAll('StarterGame', id.split('-').map(w => w[0].toUpperCase() + w.slice(1)).join('')).replace(/\n {3}Out of the starter .*? Change it into yours\. \*\//s, ' */');
  const out = {};
  for (const f of fs.readdirSync(path.join(STARTER, 'game'))) out[`src/games/${id}/${f}`] = mine(read(path.join(STARTER, 'game', f)));
  out[`test/${id}.test.mjs`] = mine(read(at('test', 'starter-game.test.mjs')));
  out[`../docs/${id}/README.md`] = mine(read(path.join(STARTER, 'README.md')));
  return out;
}
/* games/index.js with the game's line in SOURCES and in LABS, each in its A to Z place */
export function listed(index, id){
  const into = (name, end, line) => (src) => src.replace(new RegExp(`(export const ${name} = .\\n)([^]*?)\\n${end}`), (_, top, lines) => `${top}${[...lines.split(/,?\n/), line].sort((a, b) => a.split("'")[1] < b.split("'")[1] ? -1 : 1).join(',\n')}\n${end}`);
  return into('LABS', ']', `  '${id}'`)(into('SOURCES', '}', `  '${id}': () => import('./${id}/game.js')`)(index));
}

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const [id, name] = process.argv.slice(2), index = at('src', 'games', 'index.js');
  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(id || '') || !name){ console.error('usage: node tools/new-game.mjs <id> "<Name>"   (the id in small letters and dashes)'); process.exit(2); }
  const files = filesFor(id, name), there = Object.keys(files).filter(f => fs.existsSync(at(f)));
  if (there.length || read(index).includes(`'${id}'`)){ console.error(`there is already a ${id}: ${there.join(', ') || 'games/index.js'}`); process.exit(1); }
  for (const [f, text] of Object.entries(files)){ fs.mkdirSync(path.dirname(at(f)), { recursive: true }); fs.writeFileSync(at(f), text); console.log('made ' + f); }
  fs.writeFileSync(index, listed(read(index), id));
  for (const args of [['build-catalogue.mjs'], ['cover-pictures.mjs', id]]) execFileSync(process.execPath, [at('tools', args[0]), ...args.slice(1)], { cwd: APP, stdio: 'inherit' });
  console.log(`\nIt plays now, from Settings > Testing > Test games. When it is yours: node tools/cover-pictures.mjs ${id}, node tools/pacing-check.mjs ${id}, node tools/layout-check.mjs ${id};\nand put the lines howTo() says in LINES of tools/record-howto-voice.mjs, so Cubo can say them.`);
}
