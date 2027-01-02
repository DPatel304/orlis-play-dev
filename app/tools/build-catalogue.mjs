/* Writes src/games/catalogue.gen.json: what each game is (its name, moods, colours, players: every field that is plain data, not code), read from
   the games' own modules (src/games/index.js SOURCES) and what their orlis.json says for the screens around them (blurb, icon, results words...). The app starts with this alone and loads a game's code when the game starts (0199).
     node tools/build-catalogue.mjs      after adding a game or changing what it is (test/catalogue.test.mjs says when) */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { color } from '../src/games/assets/palette.js';

const plain = (v) => v === null || ['string', 'number', 'boolean'].includes(typeof v) ||
  (Array.isArray(v) ? v.every(plain) : typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && Object.values(v).every(plain));
/* a game's catalogue entry: its fields that are plain data */
export const dataOf = (g) => Object.fromEntries(Object.entries(g).filter(([, v]) => plain(v)));
/* an icon's colours by name (palette.js), looked up */
const inked = (o) => o.icon ? { ...o, icon: { ...o.icon, cols: o.icon.cols.map(c => c[0] === '#' ? c : color(c)) } } : o;
/* what a game's orlis.json says: for the catalogue here, and for its package (kit/build-feed.mjs) */
export function saysOf(id){
  const file = new URL(`../src/games/${id}/orlis.json`, import.meta.url);
  return existsSync(file) ? inked(JSON.parse(readFileSync(file, 'utf8'))) : {};
}
/* a game's whole entry: its fields, and what its orlis.json says (but for the package's own fields) */
export const entryOf = (g) => { const { by, kit, hold, ...says } = saysOf(g.id); return inked({ ...says, ...dataOf(g) }); };

if (import.meta.url === pathToFileURL(process.argv[1]).href){
  await import('../test/harness/register.mjs');          /* (the games are read as the tests read them) */
  const { SOURCES } = await import(new URL('../src/games/index.js', import.meta.url).href);      /* (not by its plain name: vite.config.js uses saysOf, and would bundle every game with it) */
  const data = {};
  for (const [id, load] of Object.entries(SOURCES).sort(([a], [b]) => a < b ? -1 : 1)) data[id] = entryOf((await load()).default);
  writeFileSync(new URL('../src/games/catalogue.gen.json', import.meta.url), `{\n${Object.entries(data).map(([id, d]) => ` ${JSON.stringify(id)}: ${JSON.stringify(d)}`).join(',\n')}\n}\n`);
  console.log(`${Object.keys(data).length} games in src/games/catalogue.gen.json`);
}
