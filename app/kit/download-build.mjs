/* ORLIS_GAMES=download (vite.config.js): an app whose games are downloaded when they are picked (src/services/own-games.js, 0300, 0304). Left out of it are Home's games, but
   for the starters, which play before anyone is signed in, and every song, picture and model that only one game uses. The shared ones (its own screens, or two games
   or more, use them) come with the app. */
import { dirname, relative } from 'node:path';
import { filesByGame, homeGames, packGame } from './build-feed.mjs';
import { allFiles, screenFiles } from './game-files.mjs';
import { writeOrlis } from '../../server/src/orlis-file.js';

export const DOWNLOAD = process.env.ORLIS_GAMES === 'download';
const STARTERS = ['pop-party', 'sky-painter'];
let once = null;
/* { uses: the files each game still in the app is played with, with: the files that come with the app, away: the files left out } */
export const split = () => (once ||= (async () => {
  const files = await allFiles(), all = await filesByGame(files), home = homeGames(), named = Object.values(all).flat();
  const stay = new Set([...screenFiles(files), ...STARTERS.flatMap(id => all[id]), ...named.filter((n, i) => named.indexOf(n) !== i)]);
  const some = (is) => [...files].filter(([name]) => is(stay.has(name))).map(([, f]) => f);
  return { uses: Object.fromEntries(Object.entries(all).filter(([id]) => !home.has(id) || STARTERS.includes(id))), with: some(is => is), away: some(is => !is) };
})());

/* What a TV downloads when each of Home's games is picked, in bytes: { id: { game: its packed code and the pictures and models only it uses, song: a song only it plays } } */
export async function downloads(){
  const files = await allFiles(), away = new Set((await split()).away.map(f => f.path));
  return Object.fromEntries(await Promise.all([...homeGames()].map(async ([id, file]) => {
    const p = await packGame(id, file, files), size = { game: writeOrlis({ 'manifest.json': JSON.stringify(p.manifest), 'game.js': p.code }).length, song: 0 };
    for (const name of p.files) if (away.has(files.get(name).path)) size[name.startsWith('song/') ? 'song' : 'game'] += files.get(name).bytes;
    return [id, size];
  })));
}

export const download = {
  name: 'orlis-download', enforce: 'pre',
  async transform(code, id){
    const file = DOWNLOAD && id.split('?')[0].match(/\/src\/(games\/index|toolbox\/art-files(?:-tv)?|toolbox\/model-files|audio\/songs)\.js$/)?.[1];
    if (!file) return null;
    if (file === 'games/index'){
      const home = homeGames(code);
      return { code: code.replace(/^  '([a-z0-9-]+)': \(\) => import\(.*\),?$/gm, (line, g) => home.has(g) && !STARTERS.includes(g) ? '' : line), map: null };
    }
    /* (each file left out, as this module names it) */
    const { away } = await split(), out = away.filter(f => f.path.endsWith({ 'audio/songs': '.ogg', 'toolbox/model-files': '.glb' }[file] || '.webp')).map(f => './' + relative(dirname(id.split('?')[0]), f.path).replace(/\\/g, '/'));
    if (file === 'audio/songs') return { code: out.reduce((c, f) => c.replace(`new URL('${f}', import.meta.url).href`, "''"), code), map: null };
    return { code: code.replace(/import\.meta\.glob\(\[?('[^\]]*?')\]?, \{/, (_, had) => `import.meta.glob([${had}, ${out.map(f => `'!${f}'`).join(', ')}], {`), map: null };
  }
};
