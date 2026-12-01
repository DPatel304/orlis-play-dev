/* Decision 0078: player colours are for players only. Every object colour (`thing.*`, what colourable things like the balloon use) is at least
   40 delta E (the bar of 0069) from every player band colour (`fav.*` in DEFAULT_PLAYER_FAVS), so a thing is never taken for a player's. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE } from '../src/games/assets/palette.js';
import { DEFAULT_PLAYER_FAVS } from '../src/tracking/pose-shared.js';

const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lab = (h) => { const [r, g, b] = rgbOf(h).map(lin); const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(...p.map((v, i) => v - q[i])); };
const MIN_DE = 40;

test('the thing group is purple, orange and teal', () => {
  assert.deepEqual(Object.keys(PALETTE.thing), ['purple', 'orange', 'teal']);
});

test('every thing colour is at least ' + MIN_DE + ' delta E from every band colour', () => {
  assert.equal(DEFAULT_PLAYER_FAVS.length, 4);
  for (const [tk, tv] of Object.entries(PALETTE.thing)) for (const k of DEFAULT_PLAYER_FAVS){
    const d = dE(tv, PALETTE.fav[k]);
    assert.ok(d >= MIN_DE, `thing.${tk} ${tv} is only ${d.toFixed(1)} from fav.${k} ${PALETTE.fav[k]}`);
  }
});
