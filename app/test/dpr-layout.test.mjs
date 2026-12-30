/* Layout at the pixel ratios real TVs use (125 to 200 %): a canvas drawn at size x pixel ratio must still be SHOWN at its size. A canvas with no CSS size is shown at its bitmap's size in CSS pixels,
   so a face drawn for 96 px at a ratio of 2 (192 bitmap pixels) was shown 192 px wide: the "made by" badge on a made game's tile on Home came out about three times its box (the pixel-ratio sweep, 2026-12-05). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { faceOf } from '../src/toolbox/faces.js';

const css = (f) => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');

test('a face canvas says its size on the page, whatever the pixel ratio', () => {
  const keep = globalThis.devicePixelRatio;
  try {
    for (const dpr of [1, 1.25, 1.5, 2]){
      globalThis.devicePixelRatio = dpr;
      const cv = faceOf({}, 96);
      assert.equal(cv.width, Math.round(96 * Math.min(2, dpr)), 'the bitmap is drawn at the screen\'s pixels (sharp)');
      assert.equal(cv.style['--avsz'], '96px', 'and the page size stays 96 px at ratio ' + dpr);
    }
  } finally { if (keep === undefined) delete globalThis.devicePixelRatio; else globalThis.devicePixelRatio = keep; }
});

test('the style sheets give a face canvas that size by default, without outweighing any sized place; the maker badge fills its box', () => {
  const base = css('style.css');
  assert.match(base, /:where\(canvas\.avface, canvas\.avpic\)\{ width:var\(--avsz,auto\); height:var\(--avsz,auto\); \}/, ':where: no weight, so every rule that sizes a face still wins');
  assert.match(css('ui/create/make.css'), /\.htile \.mkby canvas\{[^}]*width:100%; height:100%/, 'the badge canvas fills the .mkby box (5.6 units), not its bitmap');
});
