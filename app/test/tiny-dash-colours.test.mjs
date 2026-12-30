/* Tiny Dash's flat look keeps its colour rules (docs/tiny-dash.md, "the colour plan"): every zone's obstacle accent is far from every player colour (the eight `fav` colours) and every touchable (the eight
   `touch` colours), so an obstacle can never be taken for a runner or something to catch; the accent stands out from the zone's floor in value (greyscale); the touch colours and the thin ink edge are for
   the treats alone; scenery and obstacles use palette names (the colour ratchet checks raw codes). Distance is CIE76 delta E in Lab, the measure palette.test.mjs uses. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PALETTE } from '../src/games/assets/palette.js';

const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lab = (h) => { const [r, g, b] = rgbOf(h).map(lin); const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, y = 0.2126 * r + 0.7152 * g + 0.0722 * b, z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089;
  const f = (t) => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))]; };
const dE = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot(...p.map((v, i) => v - q[i])); };

/* the zones that have things to deal with, the palette name of their accent, and the colour of the floor the accent sits on (the greyscale check) */
const ACCENTS = {
  'floor world (rug race, bridge, dash)': { accent: 'accentRug', floor: ['rugTeal'] },
  'block city': { accent: 'accentCity', floor: ['rugTeal'] },
  'under the bed': { accent: 'accentBed', floor: ['bedFloor', 'bedFloorFar'] },
  'the shelf (gaps, mobile)': { accent: 'accentShelf', floor: ['bookSage', 'bookBlue', 'bookSand', 'bookRose'] }
};
const MIN_DE = 40;                      /* the old accents (a coral 14, a raspberry 10 from the orange runner and the pink) failed this by far; the new ones are 41 or more */
const MIN_DL = 20;                      /* lightness (L*) between an accent and its floor: it stands out in greyscale */

const { grey, ...FAV } = PALETTE.fav;      /* (grey is no player's colour: a player the camera can't see, 0279) */

test('every zone accent is named in the palette, and every palette accent belongs to a zone here', () => {
  for (const [name, { accent }] of Object.entries(ACCENTS)) assert.ok(PALETTE.zone[accent], `${name}: ${accent}`);
  const named = new Set(Object.values(ACCENTS).map(a => a.accent));
  for (const k of Object.keys(PALETTE.zone)) if (k.startsWith('accent')) assert.ok(named.has(k), `${k} is a zone accent with no entry in this test`);
});

test('each zone accent is at least ' + MIN_DE + ' delta E from every player colour and every touchable', () => {
  const others = { ...Object.fromEntries(Object.entries(FAV).map(([k, v]) => ['fav.' + k, v])), ...Object.fromEntries(Object.entries(PALETTE.touch).map(([k, v]) => ['touch.' + k, v])) };
  assert.equal(Object.keys(others).length, 16);
  for (const [name, { accent }] of Object.entries(ACCENTS)) for (const [k, v] of Object.entries(others)){
    const d = dE(PALETTE.zone[accent], v);
    assert.ok(d >= MIN_DE, `${name}: ${accent} ${PALETTE.zone[accent]} is only ${d.toFixed(1)} from ${k} ${v}`);
  }
});

test('each zone accent stands out from the floor it lies on by at least ' + MIN_DL + ' L* (greyscale)', () => {
  for (const [name, { accent, floor }] of Object.entries(ACCENTS)) for (const f of floor){
    const dl = Math.abs(lab(PALETTE.zone[accent])[0] - lab(PALETTE.zone[f])[0]);
    assert.ok(dl >= MIN_DL, `${name}: ${accent} is only ${dl.toFixed(1)} L* from the floor ${f}`);
  }
});

test('the runners are the boldest thing: every player colour is at least 25 delta E from every floor they run on (the rug, the wood, the bed\'s floor, the books) and more vivid than the rug and the wood', () => {
  const chroma = (h) => Math.hypot(...lab(h).slice(1));
  for (const f of ['rugTeal', 'rugWood', 'rugWoodFar', 'bedFloor', 'bookSage', 'bookBlue', 'bookSand', 'bookRose']) for (const [k, v] of Object.entries(FAV)){
    const d = dE(PALETTE.zone[f], v); assert.ok(d >= 25, `${k} is only ${d.toFixed(1)} from ${f}`);
  }
  for (const f of ['rugTeal', 'rugWood']) for (const [k, v] of Object.entries(FAV)) assert.ok(chroma(v) > chroma(PALETTE.zone[f]) + 10, `${k} is not clearly more vivid than ${f}`);
});

test('the touch colours and the ink edge are for the treats alone: no scenery, no obstacle wears them', () => {
  const art = readFileSync(new URL('../src/toolbox/playroom.js', import.meta.url), 'utf8'), zones = readFileSync(new URL('../src/games/tiny-dash/playroom-zones.js', import.meta.url), 'utf8');
  const a = art.indexOf('-- the treats'), b = art.indexOf('/* the toy box of the finish');
  assert.ok(a > 0 && b > a, 'the treats section is marked');
  const outside = (s, re) => { const out = []; let m; const g = new RegExp(re, 'g'); while ((m = g.exec(s))) if (!(m.index > a && m.index < b)) out.push(m[0]); return out; };
  assert.deepEqual(outside(art, "'touch\\.\\w+'"), [], 'a touch colour outside the treats (toolbox/playroom.js)');
  assert.deepEqual(outside(art, '\\bedge\\(Q'), [], 'an ink edge outside the treats (toolbox/playroom.js)');
  assert.ok(!/touch\./.test(zones), 'a touch colour in the zones');
  assert.ok(!/shade\.ink/.test(zones.replace(/\/\*[\s\S]*?\*\//g, '')), 'the ink edge in the zones');
});

test('no gradient inside an object and no grain: gradients are only in the zones\' big background layers', () => {
  const art = readFileSync(new URL('../src/toolbox/playroom.js', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/createLinearGradient|createRadialGradient|createPattern|putImageData/.test(art), 'toolbox/playroom.js (the toys and live pieces) has no gradient, pattern or grain');
});
