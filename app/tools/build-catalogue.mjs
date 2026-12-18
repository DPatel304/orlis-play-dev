/* Writes src/games/catalogue.gen.json: what each game is (its name, moods, colours, players: every field that is plain data, not code), read from
   the games' own modules (src/games/index.js SOURCES). The app starts with this alone and loads a game's code when the game starts (0199).
     node tools/build-catalogue.mjs      after adding a game or changing what it is (test/catalogue.test.mjs says when) */
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const plain = (v) => v === null || ['string', 'number', 'boolean'].includes(typeof v) ||
  (Array.isArray(v) ? v.every(plain) : typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && Object.values(v).every(plain));
/* a game's catalogue entry: its fields that are plain data */
export const dataOf = (g) => Object.fromEntries(Object.entries(g).filter(([, v]) => plain(v)));

if (import.meta.url === pathToFileURL(process.argv[1]).href){
  await import('../test/harness/register.mjs');          /* (the games are read as the tests read them) */
  const { SOURCES } = await import('../src/games/index.js');
  const data = {};
  for (const [id, load] of Object.entries(SOURCES)) data[id] = dataOf((await load()).default);
  writeFileSync(new URL('../src/games/catalogue.gen.json', import.meta.url), `{\n${Object.entries(data).map(([id, d]) => ` ${JSON.stringify(id)}: ${JSON.stringify(d)}`).join(',\n')}\n}\n`);
  console.log(`${Object.keys(data).length} games in src/games/catalogue.gen.json`);
}
