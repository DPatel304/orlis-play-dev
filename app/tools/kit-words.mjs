/* Writes docs/kit-words.md: the creator kit's whole guide (every word, piece, scene, move card, sound and colour, with the
   three example games), filled in exactly as a new game's folder gets it. One file of about 26 KB, so a thread making a
   quick game picks pieces and moves by name without reading the asset code (about 120 KB in src/games/assets/).

     node kit/build-creator.mjs && node tools/kit-words.mjs      (run from app/; app/test/kit-words.test.mjs checks it is current) */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TEMPLATE } from '../src/toolbox/creator-kit.gen.js';

export const OUT = fileURLToPath(new URL('../../docs/kit-words.md', import.meta.url));
export const page = () => '<!-- Made by app/tools/kit-words.mjs from the creator kit - do not edit; run it again. -->\n'
  + TEMPLATE['.claude/skills/orlis-game/SKILL.md'].replace(/^---\n[\s\S]*?\n---\n/, '');

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]){
  writeFileSync(OUT, page());
  console.log('wrote docs/kit-words.md');
}
