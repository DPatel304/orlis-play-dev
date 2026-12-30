/* Decisions 0078 and 0108: player colours are for players only. A child picks Cubo's colour from five (blue, green, yellow, pink, purple: PLAYER_FAVS), and every object colour (`thing.*`,
   what colourable things like the balloon, a cushion or a present's paper use) is at least 40 delta E (the bar of 0069) from every one of the five, and from the other object colours,
   so a thing is never taken for a player's and the object colours stay clearly apart. Purple left the object colours in 0108; cocoa, a warm cardboard brown, took its place; scarlet joined in 0111. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PALETTE } from '../src/games/assets/palette.js';
import { DEFAULT_PLAYER_FAVS, PLAYER_FAVS } from '../src/tracking/pose-shared.js';
import { CUBO_PLAYS, FAVS, PARTS } from '../src/toolbox/look.js';

const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lab = (h) => { const [r, g, b] = rgbOf(h).map(lin); const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(...p.map((v, i) => v - q[i])); };
const MIN_DE = 40;

test('there are five player colours (blue, green, yellow, pink, purple) and the first four are the defaults for guests and seats', () => {
  assert.deepEqual(PLAYER_FAVS, ['sky', 'green', 'yellow', 'pink', 'purple']);
  assert.deepEqual(DEFAULT_PLAYER_FAVS, ['sky', 'green', 'yellow', 'pink'], 'a family that never picks sees no change');
  assert.deepEqual(FAVS, PLAYER_FAVS, 'the pickable set is the five');
  assert.deepEqual(PARTS.colour, PLAYER_FAVS);
  for (const gone of ['red', 'orange', 'teal']) assert.ok(!FAVS.includes(gone), gone + ' is not a player colour');
});

test('the five player colours are at least ' + MIN_DE + ' delta E from each other', () => {
  for (const a of PLAYER_FAVS) for (const b of PLAYER_FAVS) if (a < b){
    const d = dE(PALETTE.fav[a], PALETTE.fav[b]);
    assert.ok(d >= MIN_DE, `fav.${a} and fav.${b} are only ${d.toFixed(1)} apart`);
  }
});

test('the thing group is orange, teal, cocoa and scarlet (0111): purple is a player colour now', () => {
  assert.deepEqual(Object.keys(PALETTE.thing), ['orange', 'teal', 'cocoa', 'scarlet']);
  assert.equal(PALETTE.thing.scarlet, '#ff1a1a', 'a saturated scarlet: the softer #ef4444 is only 34 from pink');
  assert.ok(!('purple' in PALETTE.thing));
});

test('every thing colour is at least ' + MIN_DE + ' delta E from every one of the five player colours', () => {
  assert.equal(PLAYER_FAVS.length, 5);
  for (const [tk, tv] of Object.entries(PALETTE.thing)) for (const k of PLAYER_FAVS){
    const d = dE(tv, PALETTE.fav[k]);
    assert.ok(d >= MIN_DE, `thing.${tk} ${tv} is only ${d.toFixed(1)} from fav.${k} ${PALETTE.fav[k]}`);
  }
});

test('the four object colours are clearly different from each other (at least ' + MIN_DE + ' delta E)', () => {
  const names = Object.keys(PALETTE.thing);
  for (const a of names) for (const b of names) if (a < b){
    const d = dE(PALETTE.thing[a], PALETTE.thing[b]);
    assert.ok(d >= MIN_DE, `thing.${a} and thing.${b} are only ${d.toFixed(1)} apart`);
  }
});

test('Cubo playing along has a colour of his own (0301): no player can pick it, and it is as far from all five as an object colour is', () => {
  assert.ok(!FAVS.includes(CUBO_PLAYS.colour));
  for (const f of PLAYER_FAVS) assert.ok(dE(PALETTE.fav[CUBO_PLAYS.colour], PALETTE.fav[f]) >= MIN_DE, `too close to ${f}`);
});
