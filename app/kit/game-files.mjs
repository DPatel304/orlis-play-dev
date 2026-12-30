/* The files a game of ours is played with (0304): its songs, painted pictures and 3D models. Each is published once, named by its content, however many games
   use it (kit/build-feed.mjs), and a TV downloads the ones it lacks with the first game that needs them (src/services/own-games.js). */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
/* where each kind is kept, and a file's name in it */
const KINDS = { picture: ['art/pilot', '.webp'], model: ['art/models', '.glb'], song: ['audio/songs', '.ogg'] };
const fileAt = (path) => { const data = readFileSync(path); return { path, sha256: createHash('sha256').update(data).digest('hex'), bytes: data.length }; };
/* every file: 'picture/moon' -> { path, sha256, bytes, song: what the song player knows of it (audio/songs.js) } (a picture's other tries, 'moon~2', never leave the repository) */
export async function allFiles(){
  const { SONGS } = await songs();
  return new Map(Object.entries(KINDS).flatMap(([kind, [dir, ext]]) => readdirSync(join(src, dir)).filter(f => f.endsWith(ext) && !f.includes('~')).sort().map(f => {
    const path = join(src, dir, f), name = f.slice(0, -ext.length), { src: _, ...song } = kind === 'song' && SONGS[name] || {};
    return [`${kind}/${name}`, { ...fileAt(path), ...(kind === 'song' ? { song } : {}) }];
  })));
}
const songs = () => import(new URL('../src/audio/songs.js', import.meta.url).href);      /* (not by its plain name: vite.config.js would bundle it) */

/* What Home shows of a game: its cover pictures and its moving preview, for an app made before the game was: [['cover/leaf-pile', { path, sha256, bytes }]...] */
export const coversOf = (id) => [...['', '-wide', '-big'].map(which => [`cover/${id}${which}`, `games/${id}/cover${which}.webp`]), [`clip/${id}`, `art/clips/${id}.webm`]]
  .filter(([, path]) => existsSync(join(src, path))).map(([name, path]) => [name, fileAt(join(src, path))]);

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

/* The files that stay in an app whose games are downloaded (vite.config.js, ORLIS_GAMES=download): what its own screens, and the games made in Create, draw with
   (none plays a song or shows a model of its own). */
export function screenFiles(files){
  const code = [];
  (function read(dir){ for (const d of readdirSync(dir, { withFileTypes: true })){
    if (d.isDirectory()){ if (dir !== join(src, 'games') || ['assets', 'play', 'types'].includes(d.name)) read(join(dir, d.name)); }
    else if (d.name.endsWith('.js')) code.push(readFileSync(join(dir, d.name), 'utf8'));
  } })(src);
  return namedIn(code.join('\n'), [...files.keys()].filter(n => n.startsWith('picture/')));
}
