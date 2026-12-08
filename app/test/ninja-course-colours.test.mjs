/* Ninja Course keeps the colour rules (docs/game-recipe.md, "the checks"; 0069, 0078; docs/ninja-course/README.md): the five player colours belong to players alone (the runner and its ghost, the lane's start flag,
   the faces); the obstacles are in the three object colours and cardboard, far from every player colour; the touch colours are for catchables (there are none here); the floors are calmer than the runners
   (the lawn is less vivid than every player colour and the players are far from it). Every colour is a palette name (the colour ratchet checks raw codes). Distance is CIE76 delta E in Lab. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PALETTE } from '../src/games/assets/palette.js';

const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lab = (h) => { const [r, g, b] = rgbOf(h).map(lin); const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(...p.map((v, i) => v - q[i])); };
const chroma = (h) => Math.hypot(...lab(h).slice(1));
const src = (f) => readFileSync(new URL('../src/games/' + f, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const FILES = ['ninja-course-art.js', 'ninja-course-stages.js'];
/* every palette name the art writes (a quoted group.name that is in the palette) */
const namesIn = (s) => [...new Set([...s.matchAll(/'([a-z]+)\.([A-Za-z]+)'/g)].filter(m => PALETTE[m[1]] && PALETTE[m[1]][m[2]]).map(m => m[1] + '.' + m[2]))];
const hex = (n) => { const [g, k] = n.split('.'); return PALETTE[g][k]; };
const FAV = Object.entries(PALETTE.fav).filter(([k]) => ['sky', 'green', 'yellow', 'pink', 'purple'].includes(k));

test('the five player colours are for players alone: not one is named in the backyard art (the lane flag takes its player\'s colour from the crew)', () => {
  for (const f of FILES) for (const n of namesIn(src(f))) assert.ok(!n.startsWith('fav.'), `${f} names ${n}`);
  assert.match(src('ninja-course-stages.js'), /crew\.colourNames\(\)\[i\]/, 'the start flag is the lane\'s player');
});

test('the touch colours are for catchables: nothing in the course wears one', () => {
  for (const f of FILES) for (const n of namesIn(src(f))) assert.ok(!n.startsWith('touch.'), `${f} names ${n}`);
});

test('the obstacles are in the object colours and cardboard, each at least 25 delta E from every player colour', () => {
  const obstacle = ['thing.cocoa', 'thing.orange', 'thing.teal', 'room.wood', 'room.woodLight', 'room.woodDark'];
  for (const n of obstacle) for (const [k, v] of FAV) assert.ok(dE(hex(n), v) >= 25, `${n} is only ${dE(hex(n), v).toFixed(1)} from fav.${k}`);
  /* the object colours keep the larger rule of 0078 (thing-colours.test.mjs: 40) */
  for (const n of ['thing.cocoa', 'thing.orange', 'thing.teal']) for (const [k, v] of FAV) assert.ok(dE(hex(n), v) >= 40, `${n} is only ${dE(hex(n), v).toFixed(1)} from fav.${k}`);
});

test('the floors are calmer than the runners: the lawn and the path are less vivid than every player colour, and every player colour is far from them', () => {
  for (const n of ['meadow.lawn', 'meadow.grass', 'meadow.soft']) for (const [k, v] of FAV){
    assert.ok(chroma(v) > chroma(hex(n)) + 10, `fav.${k} is not clearly more vivid than ${n}`);
    assert.ok(dE(hex(n), v) >= 25, `fav.${k} is only ${dE(hex(n), v).toFixed(1)} from ${n}`);
  }
});

test('every colour in the art is a palette name: no raw colour codes in the backyard art or its stages', () => {
  for (const f of FILES){ const s = src(f); assert.equal((s.match(/#[0-9a-fA-F]{3,8}\b/g) || []).length, 0, f + ' has a raw colour code'); assert.equal((s.match(/\brgba?\(/g) || []).length, 0, f + ' has rgb()'); }
  /* and every name it writes is in the palette */
  for (const f of FILES) for (const m of src(f).matchAll(/color\('([a-z]+)\.([A-Za-z]+)'/g)) assert.ok(PALETTE[m[1]] && PALETTE[m[1]][m[2]], `${f}: ${m[1]}.${m[2]}`);
});

test('the thin ink edge is for characters alone: only the cat and the runners are edged (the runner is figure-side.js); the scenery and obstacles in the art have none', () => {
  const art = src('ninja-course-art.js');
  /* the ink is used by the cat (a character), the split sign's card (a sign, not scenery), and the small edge helper; no drawer of a prop, an obstacle or the scenery strokes it */
  const fnOf = (idx) => { const head = art.slice(0, idx).lastIndexOf('export function '); return head < 0 ? null : art.slice(head + 16, art.indexOf('(', head)); };
  const allowed = new Set(['cat', 'owl', 'splitSign']);       /* (the owl is the treetop trail's watcher, 2026-12-08) */
  let n = 0;
  for (const m of art.matchAll(/INK\(\)/g)){ const fn = fnOf(m.index); if (fn == null) continue; n++; assert.ok(allowed.has(fn), `the ink in ${fn}()`); }
  assert.ok(n >= 3, 'the cat and the sign use it');
});
