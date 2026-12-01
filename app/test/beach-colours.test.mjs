/* The sunny beach of Keep It Up! (docs/games/keep-it-up.md): every colour of the palette's `beach` group is at least 40 delta E (the bar of 0069) from every player
   band colour, so scenery and creatures are never taken for a player; the sea is a pale, soft blue-green that does not look like the object colour thing.teal; the scenery
   (sky, sea, sand, umbrella) is lighter and less vivid than every player and object colour. Distance is CIE76 delta E in Lab, as palette.test.mjs measures it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PALETTE } from '../src/games/assets/palette.js';
import { DEFAULT_PLAYER_FAVS } from '../src/tracking/pose-shared.js';

const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lab = (h) => { const [r, g, b] = rgbOf(h).map(lin); const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(...p.map((v, i) => v - q[i])); };
const chroma = (h) => Math.hypot(...lab(h).slice(1));
const MIN_DE = 40;
const SCENERY = ['sky', 'skyLow', 'sea', 'sand', 'sandDeep', 'umbrella'];

test('the beach group names the colours the stills use', () => {
  assert.deepEqual(Object.keys(PALETTE.beach), ['sky', 'skyLow', 'sea', 'sand', 'sandDeep', 'umbrella', 'crab', 'gull', 'beak']);
});

test('every beach colour is at least ' + MIN_DE + ' delta E from every player band colour', () => {
  assert.equal(DEFAULT_PLAYER_FAVS.length, 4);
  for (const [k, v] of Object.entries(PALETTE.beach)) for (const f of DEFAULT_PLAYER_FAVS){
    const d = dE(v, PALETTE.fav[f]);
    assert.ok(d >= MIN_DE, `beach.${k} ${v} is only ${d.toFixed(1)} from fav.${f} ${PALETTE.fav[f]}`);
  }
});

test('the sea is pale and soft, at least ' + MIN_DE + ' delta E from thing.teal, and much lighter and less vivid than it', () => {
  const sea = PALETTE.beach.sea, teal = PALETTE.thing.teal;
  assert.ok(dE(sea, teal) >= MIN_DE, 'sea is only ' + dE(sea, teal).toFixed(1) + ' from thing.teal');
  assert.ok(lab(sea)[0] - lab(teal)[0] >= 20, 'sea is not clearly lighter than thing.teal');
  assert.ok(chroma(sea) < chroma(teal) / 2, 'sea is not much less vivid than thing.teal');
});

test('the beach scenery is lighter and less vivid than every player and object colour', () => {
  const players = DEFAULT_PLAYER_FAVS.map(n => PALETTE.fav[n]), things = Object.values(PALETTE.thing);
  for (const k of SCENERY) for (const v of [...players, ...things]){
    assert.ok(lab(PALETTE.beach[k])[0] > lab(v)[0], `beach.${k} is not lighter than ${v}`);
    assert.ok(chroma(PALETTE.beach[k]) < chroma(v) - 10, `beach.${k} is not clearly less vivid than ${v}`);
  }
});

test('the beach art draws with palette names only, and keeps its ink edge to characters and touchables', () => {
  const src = readFileSync(new URL('../src/kit2d/beach.js', import.meta.url), 'utf8');
  assert.equal((src.match(/#[0-9a-f]{3,8}\b|\brgba?\(|\bhsla?\(/gi) || []).length, 0, 'a raw colour code in beach.js');
  const scenery = src.slice(src.indexOf('export function umbrella'), src.indexOf('export const HORIZON'));
  assert.ok(!/INK\(\)|shade\.ink|edge\(/.test(scenery), 'the umbrella and the sandcastle have no ink edge');
});
