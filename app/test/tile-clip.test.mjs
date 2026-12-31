/* The lit tile's clip (0294): lit for a second it plays once, one at a time, and goes when the light moves. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { tileClip, CLIP_AFTER } from '../src/ui/menu/tile-clip.js';
import { GAMES, LABS } from '../src/games/index.js';
import { ROW_PICKS, BIG_PICK } from '../src/ui/menu/season-games.js';

const dir = new URL('../src/art/clips/', import.meta.url), files = readdirSync(dir);
const tile = (id, kind = 'game') => ({ el: document.createElement('div'), item: { kind, g: { id } } });
const clips = (t) => [...t.el.children].filter(e => e.className.includes('hclip')).length;

test('a clip starts once the tile has been lit for a second, and only once', () => {
  const asked = [], c = tileClip(id => { asked.push(id); return id + '.webm'; }), t = tile('a');
  c.light(t); c.tick(5); c.tick(5 + CLIP_AFTER - 0.1); assert.equal(clips(t), 0, 'not yet');
  c.tick(5 + CLIP_AFTER); assert.equal(clips(t), 1);
  c.light(t); c.tick(20); assert.deepEqual(asked, ['a'], 'lit again where it is: nothing new');
});

test('moving on before the second is up loads nothing, and a tile with no clip stays as it is', () => {
  const asked = [], c = tileClip(id => { asked.push(id); return null; }), a = tile('a'), b = tile('b');
  c.light(a); c.tick(1); c.light(b); c.tick(1.5); c.tick(1.5 + CLIP_AFTER); assert.deepEqual(asked, ['b']); assert.equal(clips(b), 0);
  c.light(null); c.tick(9); assert.deepEqual(asked, ['b']);
  c.light(tile('s', 'season')); c.tick(10); c.tick(12); assert.deepEqual(asked, ['b'], 'only a game has one');
});

test('the clips are the games\' own, small, and every game Home leads with has one (node tools/cover-clips.mjs)', () => {
  const ids = [...GAMES, ...LABS].map(g => g.id);
  for (const f of files){ assert.ok(ids.includes(f.replace('.webm', '')), f); assert.ok(statSync(new URL(f, dir)).size < 260_000, f + ': small'); }
  for (const id of [BIG_PICK, ...ROW_PICKS]) assert.ok(files.includes(id + '.webm'), id);
});
