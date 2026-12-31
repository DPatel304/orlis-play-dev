/* One shared assets folder (0314): src/assets/ has what several games, the toolbox or the UI use, once; what one game alone uses is in its own folder. (node tools/asset-use.mjs lists it all) */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { artFiles, usersOf } from '../tools/asset-use.mjs';
import { BORROWED, SONGS, THEME_SONGS } from '../src/audio/songs.js';
import { GAMES, LABS } from '../src/games/index.js';

const SRC = new URL('../src/', import.meta.url), ART = artFiles();

test('no file is there twice: a game uses the shared one by name, never its own copy', () => {
  const seen = {}, twice = [];
  for (const f of readdirSync(SRC, { recursive: true }).filter(f => /^(assets|games)[\\/].*\.(webp|glb|ogg|mp3|webm)$/.test(f))){
    const h = createHash('md5').update(readFileSync(new URL(f, SRC))).digest('hex');
    if (seen[h]) twice.push(`${f} is ${seen[h]}`); else seen[h] = f;
  }
  assert.deepEqual(twice, []);
  const at = {};
  for (const a of ART) (at[a.slot] ||= new Set()).add(a.game || 'assets');
  assert.deepEqual(Object.entries(at).filter(([, w]) => w.size > 1).map(([s, w]) => `${s}: ${[...w].join(', ')}`), [], 'one name, one picture or model: a different look needs a new name');
});

test('what one game alone draws is in its folder, and what others draw too is shared', () => {
  const wrong = ART.map(a => ({ ...a, users: usersOf(a.slot) })).filter(({ game, users }) => game ? users.some(u => u !== game) : users.length === 1 && users[0] !== 'toolbox')
    .map(({ file, game, users }) => game ? `${file}: ${users.join(', ')} use it, so move it to src/assets/` : `${file}: only ${users[0]} uses it, so move it to src/games/${users[0]}/art/`);
  assert.deepEqual(wrong, []);
});

test('a song one game alone plays is in its folder', () => {
  const players = (song) => new Set([...[...GAMES, ...LABS].filter(g => g.id === song || g.songs?.some(s => s.id === song)).map(g => g.id), ...Object.keys(BORROWED).filter(g => BORROWED[g] === song), ...Object.values(THEME_SONGS).filter(s => s === song).flatMap(() => ['a theme', 'its games'])]);
  for (const [id, s] of Object.entries(SONGS)){
    const own = /\/games\/([^/]+)\/song\.ogg$/.exec(s.src)?.[1], who = [...players(id)];
    assert.equal(own, who.length === 1 ? who[0] : undefined, `${id} is played by ${who.join(', ')}`);
  }
});
