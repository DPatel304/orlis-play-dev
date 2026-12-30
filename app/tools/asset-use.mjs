#!/usr/bin/env node
/* Which pictures, 3D models and songs each game uses, and which are its own (0314). Shared ones are in src/assets/; what one game alone uses is in its folder.
   Usage (from app/): node tools/asset-use.mjs [game id]
   A picture or model is used where code says its name, or the start of a name it finishes itself (`zubu-${pose}`, 'layer-far' + '@winter'). So the toolbox naming one makes it
   shared: any game may draw it. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = fileURLToPath(new URL('../src/', import.meta.url));
const list = (dir) => fs.existsSync(SRC + dir) ? fs.readdirSync(SRC + dir, { recursive: true }).map(f => `${dir}/${f}`.replaceAll('\\', '/')) : [];
const gameOf = (f) => { const id = /^games\/([^/]+)\//.exec(f)?.[1]; return id && fs.existsSync(`${SRC}games/${id}/orlis.json`) ? id : null; };
/* (these only list what there is) */
const LISTS = /^(kit3d\/look-sheets|audio\/songs\/data|audio\/voice-lines|audio\/howto-voice|.*\.gen)\.js$/;

export const slotOf = (f) => path.basename(f).replace(/(~\w+)?\.\w+$/, '');
/* every picture and model: { file, slot, game: the game whose folder it is in, or null } */
export const artFiles = () => [...list('assets/pictures'), ...list('assets/models'), ...list('games').filter(f => gameOf(f) && /\/art\/[^/]+\.(webp|glb)$/.test(f))]
  .filter(f => /\.(webp|glb)$/.test(f)).map(file => ({ file, slot: slotOf(file), game: gameOf(file) }));

export const slotsIn = (ext) => [...new Set(artFiles().filter(a => a.file.endsWith(ext)).map(a => a.slot))];

/* a song's file: a game's own is in its folder, any other is shared */
export const songFile = (id) => SRC + (fs.existsSync(`${SRC}games/${id}/song.ogg`) ? `games/${id}/song.ogg` : `assets/songs/${id}.ogg`);
export const songIds = () => [...list('assets/songs').map(slotOf), ...list('games').filter(f => /^games\/[^/]+\/song\.ogg$/.test(f)).map(f => f.split('/')[1])].sort();

let said = null;
const code = () => said ||= list('.').filter(f => f.endsWith('.js')).map(f => f.replace(/^\.\//, '')).filter(f => !LISTS.test(f)).map(f => {
  const s = fs.readFileSync(SRC + f, 'utf8').replace(/(?<![\w.*~'"`])\/\*[\s\S]*?\*\//g, ' ').replace(/^\s*\/\/.*$/gm, '');
  return { by: gameOf(f) || 'toolbox', text: s.replaceAll("\\'", "'"), words: new Set(s.match(/[A-Za-z0-9][\w-]*(@\w+)?/g)), starts: [...s.matchAll(/['"`]([a-z][\w-]*-)(?:\$\{|['"] *\+)/g)].map(m => m[1]) };
});
/* who uses a slot: game ids, and 'toolbox' for shared code. A picture for one theme (layer-far@winter) is used by whoever uses the plain one */
export const usersOf = (slot) => [...new Set(code().filter(c => c.words.has(slot) || c.words.has(slot.split('@')[0]) || c.starts.some(p => slot.startsWith(p))).map(c => c.by))].sort();
/* the games whose code has these words in it (a spoken line) */
export const usersOfText = (words) => [...new Set(code().filter(c => c.text.includes(words)).map(c => c.by))].sort();

if (process.argv[1] === fileURLToPath(import.meta.url)){
  const only = process.argv[2], kb = (l) => Math.round(l.reduce((n, a) => n + fs.statSync(SRC + a.file).size, 0) / 1024);
  const art = artFiles().map(a => ({ ...a, users: usersOf(a.slot) }));
  if (only) for (const a of art.filter(a => a.users.includes(only))) console.log(`${a.game ? 'own   ' : 'shared'}  ${a.slot}  (${kb([a])} KB)`);
  else {
    for (const id of [...new Set(art.flatMap(a => a.users))].filter(u => u !== 'toolbox').sort()){
      const mine = art.filter(a => a.game === id), others = art.filter(a => !a.game && a.users.includes(id));
      console.log(`${id.padEnd(24)} own ${String(mine.length).padStart(3)} (${kb(mine)} KB)   shared ${String(others.length).padStart(3)} (${kb(others)} KB)`);
    }
    for (const a of art.filter(a => !a.users.length)) console.log(`nobody uses ${a.file} (${kb([a])} KB)`);
  }
}
