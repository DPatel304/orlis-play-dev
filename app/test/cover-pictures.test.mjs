/* Home's cover pictures (the owner, 2026-12-18: "as light and quick as possible"): every cover recipe (ui/cover-art.js) has its pictures in
   src/art/covers/, made by tools/cover-pictures.mjs, so Home shows pictures and loads none of the games' code to start. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import PICS from '../src/ui/cover-pics.gen.js';
import { ART, popoutOf } from '../src/ui/cover-art.js';
import { BIG_GAMES } from '../src/ui/season-games.js';

const dir = new URL('../src/art/covers/', import.meta.url), src = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');
const RUN = 'run node tools/cover-pictures.mjs and commit what it makes';

test('every cover recipe has its pictures: the square close-up, the wide scene, the big spot\'s close-up for the games that can have it, and the vacant one where a piece pops out', () => {
  assert.deepEqual(PICS.ids, Object.keys(ART).sort(), `the list of cover pictures matches the recipes (${RUN})`);
  const want = PICS.ids.flatMap(id => [id, ...(BIG_GAMES.includes(id) ? [id + '-big'] : []), id + '-wide', ...(popoutOf(id).vacate ? [id + '-vacant'] : [])].map(n => n + '.webp'));
  for (const f of want) assert.ok(existsSync(new URL(f, dir)), `${f} (${RUN})`);
  assert.deepEqual(readdirSync(dir).sort(), want.sort(), 'no picture that no recipe draws');
  for (const f of want) assert.ok(readFileSync(new URL(f, dir)).length < 160_000, f + ': small');
});

test('the recipes stay out of the start: only the pop-out (off, 0181) and a cover drawn live load them, and those load them when needed', () => {
  const statics = readdirSync(new URL('../src/ui/', import.meta.url)).filter(f => f.endsWith('.js') && /^import [^;]*from '\.\/cover-art\.js'/m.test(src('ui/' + f)));
  assert.deepEqual(statics, ['popout.js']);
  assert.match(src('ui/covers.js'), /import\('\.\/cover-art\.js'\)/);
  assert.doesNotMatch(src('ui/home.js'), /^import [^;]*'\.\/popout\.js'/m, 'Home loads the pop-out only when it is on');
});
