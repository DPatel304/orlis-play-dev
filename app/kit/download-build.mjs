/* ORLIS_GAMES=download (vite.config.js): an app whose games are downloaded when they are picked (src/ui/own-games.js, 0300, 0304). Left out of it are Home's games, but
   for the starters, which play before anyone is signed in, and every song, picture and model that neither its own screens nor the starters use. */
import { dirname, relative } from 'node:path';
import { filesInApp, homeGames } from './build-feed.mjs';
import { allFiles, screenFiles } from './game-files.mjs';

export const DOWNLOAD = process.env.ORLIS_GAMES === 'download';
const STARTERS = ['pop-party', 'sky-painter'];
let once = null;
/* { uses: the files each game still in the app is played with, away: the files left out } */
export const split = () => (once ||= (async () => {
  const files = await allFiles(), uses = await filesInApp(STARTERS, files), stay = new Set([...screenFiles(files), ...STARTERS.flatMap(id => uses[id])]);
  return { uses, away: [...files].filter(([name]) => !stay.has(name)).map(([, f]) => f) };
})());

export const download = {
  name: 'orlis-download', enforce: 'pre',
  async transform(code, id){
    const file = DOWNLOAD && id.split('?')[0].match(/\/src\/(games\/index|ui\/art-files(?:-tv)?|ui\/model-files|audio\/songs)\.js$/)?.[1];
    if (!file) return null;
    if (file === 'games/index'){
      const home = homeGames(code);
      return { code: code.replace(/^  '([a-z0-9-]+)': \(\) => import\(.*\),?$/gm, (line, g) => home.has(g) && !STARTERS.includes(g) ? '' : line), map: null };
    }
    /* (each file left out, as this module names it) */
    const { away } = await split(), out = away.filter(f => f.path.endsWith({ 'audio/songs': '.ogg', 'ui/model-files': '.glb' }[file] || '.webp')).map(f => './' + relative(dirname(id.split('?')[0]), f.path).replace(/\\/g, '/'));
    if (file === 'audio/songs') return { code: out.reduce((c, f) => c.replace(`new URL('${f}', import.meta.url).href`, "''"), code), map: null };
    return { code: code.replace(/import\.meta\.glob\(\[?('[^\]]*?')\]?, \{/, (_, had) => `import.meta.glob([${had}, ${out.map(f => `'!${f}'`).join(', ')}], {`), map: null };
  }
};
