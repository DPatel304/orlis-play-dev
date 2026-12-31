/* The files a game of ours is played with (0304): its songs, painted pictures and 3D models. Each is published once, named by its content, however many games
   use it (kit/build-feed.mjs), and a TV downloads the ones it lacks with the first game that needs them (src/services/own-games.js). */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { artFiles, songFile, songIds } from '../tools/asset-use.mjs';

const src = fileURLToPath(new URL('../src/', import.meta.url));
const fileAt = (path) => { const data = readFileSync(path); return { path, sha256: createHash('sha256').update(data).digest('hex'), bytes: data.length }; };
/* every file: 'picture/moon' -> { path, sha256, bytes, shared: two games or more, or the app itself, use it (it is in src/assets/, 0314), song: what the song player
   knows of it (audio/songs.js) } (a picture's other tries, 'moon~2', never leave the repository) */
export async function allFiles(){
  const { SONGS } = await songs(), file = (name, path, more) => [name, { ...fileAt(path), shared: path.startsWith(src + 'assets/'), ...more }];
  return new Map([
    ...artFiles().filter(a => !a.file.includes('~')).sort((a, b) => a.slot < b.slot ? -1 : 1).map(a => file(`${a.file.endsWith('.glb') ? 'model' : 'picture'}/${a.slot}`, src + a.file)),
    ...songIds().map(id => { const { src: _, ...song } = SONGS[id] || {}; return file('song/' + id, songFile(id), { song }); })
  ]);
}
const songs = () => import(new URL('../src/audio/songs.js', import.meta.url).href);      /* (not by its plain name: vite.config.js would bundle it) */

/* What Home shows of a game: its cover pictures and its moving preview, for an app made before the game was: [['cover/leaf-pile', { path, sha256, bytes }]...] */
export const coversOf = (id) => [...['', '-wide', '-big'].map(which => [`cover/${id}${which}`, `games/${id}/cover${which}.webp`]), [`clip/${id}`, `games/${id}/clip.webm`]]
  .filter(([, path]) => existsSync(src + path)).map(([name, path]) => [name, fileAt(src + path)]);

/* The pictures and models some code names: by the whole name ('moon'), or by its first part when the rest is put on as it runs ('spring-' + k). Shared drawing
   code names some a game never draws: they cost one download, once, for all games. */
const { DERIVED } = await import(new URL('../src/toolbox/art-slots.js', import.meta.url).href);      /* (pictures recoloured from another one: they need that one) */
const TREES = ['autumn-tree', 'autumn-tree-wide'];      /* (one tree and its wide sister: toolbox/art-slots.js treeAt) */
export function namedIn(code, names){
  const said = new Set([...code.matchAll(/["'`]([a-z0-9][\w@.-]*)(?=["'`]|\$\{)/g)].map(m => m[1])), starts = [...said].filter(s => /..[-@]$/.test(s));
  for (const [d, { from }] of Object.entries(DERIVED)) if (said.has(d)) said.add(from);
  if (TREES.some(t => said.has(t))) TREES.forEach(t => said.add(t));
  return names.filter(n => { const [kind, slot] = n.split('/'); return (kind === 'picture' || kind === 'model') && (said.has(slot) || starts.some(s => slot.startsWith(s))); });
}

/* All the files a game is played with, from its catalogue entry and its code as packed: ['picture/moon', 'song/leaf-pile'...] */
export async function filesOf(game, code, files){
  const { SONGS, songFor } = await songs(), own = songFor(game.id, game.theme)?.src, picks = JSON.stringify(game.songs || []);
  return [...namedIn(code, [...files.keys()]), ...Object.keys(SONGS).filter(id => SONGS[id].src === own || picks.includes(`"${id}"`)).map(id => 'song/' + id)];
}
