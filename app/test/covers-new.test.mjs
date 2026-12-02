/* The two covers that were missing (owner's home mock-up, 2026-12-02): Cubion's Long Way Home now has its own painted art (Save the Harvest was to have one too; the owner hid that game from Home on 2026-12-02, so its cover was dropped), in the master palette by name.
   Before, it fell back to a generated gradient and looked plain on Home. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom } from './harness/browser.mjs';
resetDom();
const { hasArt, makeCover, TITLES, styleOf } = await import('../src/ui/covers.js');
const { BLURB } = await import('../src/ui/menu.js');
const src = readFileSync(new URL('../src/ui/covers.js', import.meta.url), 'utf8');

/* a canvas context that takes any drawing call, and remembers the colours it was given */
function recorder(){
  const fills = [], log = {};
  const c = new Proxy({}, {
    get(t, k){
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: (o, col) => fills.push(col) });
      if (k === 'measureText') return () => ({ width: 10 });
      return (...a) => { log[k] = (log[k] || 0) + 1; };
    },
    set(t, k, v){ if (k === 'fillStyle' || k === 'strokeStyle') fills.push(v); t[k] = v; return true; }
  });
  return { c, fills, log };
}
const canvas = (ctx) => ({ width: 0, height: 0, getContext: () => ctx, toDataURL: () => 'data:x' });

test('Cubion\'s Long Way Home has its own cover art now', () => {
  assert.ok(hasArt('cubions-long-way-home'));
  for (const id of ['cubions-long-way-home']){
    assert.ok(styleOf(id), 'a title style');
    assert.ok(BLURB[id], 'a one-line blurb for its card and the big hero');
  }
});

test('they are drawn (art, then the cover with its title) with the palette by name: no raw colour code in either', () => {
  const was = document.createElement;
  const made = [];
  document.createElement = (tag) => { if (tag !== 'canvas') return was.call(document, tag); const r = recorder(); made.push(r); return canvas(r.c); };
  try {
    for (const id of ['cubions-long-way-home']){
      made.length = 0;
      const cv = makeCover({ id, name: id }, { w: 960, h: 600 });
      assert.ok(cv && cv.art && cv.cover, id + ' makes art and a cover');
      const art = made[0];
      assert.ok((art.log.arc || 0) + (art.log.ellipse || 0) + (art.log.roundRect || 0) > 10, id + ' has real drawing in it: ' + JSON.stringify(art.log));
      assert.ok(art.fills.length > 10, 'with colours');
    }
  } finally { document.createElement = was; }
  for (const id of ['cubions-long-way-home']){
    const at = src.indexOf(`  '${id}': (c, W, H) => {`); assert.ok(at > 0, id);
    const end = src.indexOf('\n  },\n', at), body = src.slice(at, end);
    assert.deepEqual(body.match(/#[0-9a-fA-F]{3,8}\b|\b(?:rgb|hsl)a?\s*\(/g) || [], [], id + ': colours by name, not by code');
    assert.ok((body.match(/color\('/g) || []).length >= 5, id + ' names its colours');
  }
});
