import { bundleLib } from './kit/build-orlis.mjs';
import { builtInSources, homeGames } from './kit/build-feed.mjs';
import { liveModule } from './kit/live.mjs';

/* The shared kit library (kit/runtime/lib.js): built with the app, and loaded by the sandbox the first time a kit 3 Store game
   starts (src/services/sandbox.js), so a downloaded game carries only its own code. */
const LIB = 'virtual:orlis-kit-lib';
const kitLibrary = {
  name: 'orlis-kit-library',
  resolveId: (id) => id === LIB ? '\0' + LIB : null,
  async load(id){ if (id === '\0' + LIB) return `export default ${JSON.stringify(await bundleLib())};`; }
};

/* What each built-in game is (src/services/own-games.js): noted in a real build, so a TV can tell a changed game in the games feed from its
   own copy. In development, nothing: the games in your own folder always play, and the feed never stands in for them. */
const BUILT = 'virtual:orlis-built-in';
let command = 'serve';
const builtIn = {
  name: 'orlis-built-in',
  configResolved: (c) => { command = c.command; },
  resolveId: (id) => id === BUILT ? '\0' + BUILT : null,
  async load(id){ if (id === '\0' + BUILT) return `export default ${JSON.stringify(command === 'build' ? await builtInSources() : { dev: true })};`; }
};

/* the live parts of the app a downloaded game of our own asks for (kit/live.mjs, src/services/own-games.js) */
const LIVE = 'virtual:orlis-live';
const live = { name: 'orlis-live', resolveId: (id) => id === LIVE ? '\0' + LIVE : null, load: (id) => id === '\0' + LIVE ? liveModule() : null };

/* ORLIS_GAMES=download: Home's games are not in the build but for the two that play before anyone is signed in; each is downloaded when it is picked
   (src/services/own-games.js) */
const STARTERS = ['pop-party', 'sky-painter'];
const download = {
  name: 'orlis-download', enforce: 'pre',
  transform(code, id){
    if (process.env.ORLIS_GAMES !== 'download' || !id.split('?')[0].endsWith('/src/games/index.js')) return null;
    const away = new Set([...homeGames(code).keys()].filter(g => !STARTERS.includes(g)));
    return { code: code.replace(/^  '([a-z0-9-]+)': \(\) => import\(.*\),?$/gm, (line, g) => away.has(g) ? '' : line), map: null };
  }
};

export default {
  server: { host: true, port: 5173 },
  /* (development: the libraries are found from the app's own page at start. Found later, when a game first loads one, vite reloads every open page) */
  optimizeDeps: { entries: ['index.html'] },
  build: { target: 'es2020' },
  plugins: [download, kitLibrary, builtIn, live]
};
