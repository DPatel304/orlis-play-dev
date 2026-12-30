/* The songs, painted pictures and 3D models games are played with, that this app does not carry (0304): own-games.js downloads each once, with the first game that
   needs it, and gives it here to the part that uses it. A new game's cover pictures and moving preview come with the list. By name, as everywhere: 'picture/moon', 'model/base-kart', 'song/leaf-pile'. */
import { FILES, givePicture } from '../toolbox/art-slots.js';
import { COVERS, giveCover } from './covers.js';
import { MODEL_FILES } from '../toolbox/model-files.js';
import { CLIPS, giveClip } from './tile-clip.js';
import { SONGS, giveSong } from '../audio/songs.js';

const named = (kind, o) => Object.keys(o).map(n => `${kind}/${n}`);
const IN_APP = new Set([...named('picture', FILES), ...named('model', MODEL_FILES), ...named('song', SONGS).filter(n => SONGS[n.slice(5)].src), ...COVERS.map(n => 'cover/' + n), ...CLIPS.map(n => 'clip/' + n)]);
export const inApp = (name) => IN_APP.has(name);

const given = new Map();      /* name -> the hash of the one in use */
/* f: { name, sha256, song };  blob: its bytes, asked for only when it is not in use already. A promise: it can be drawn or played. */
export async function give(f, blob){
  if (given.get(f.name) === f.sha256) return;
  const [kind, id] = f.name.split('/'), url = URL.createObjectURL(await blob());
  given.set(f.name, f.sha256);
  if (kind === 'song') giveSong(id, url, f.song);
  else if (kind === 'model') MODEL_FILES[id] = url;
  else if (kind === 'cover') giveCover(id, url);
  else if (kind === 'clip') giveClip(id, url);
  else await givePicture(id, url);
}
