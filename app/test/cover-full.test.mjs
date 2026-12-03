/* The full-screen cover (ui/cover-full.js; decision 0095): every game that launches has one, in the screen's own shape, as two pictures (the art, and the cover with its title). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resetDom, document } from './harness/browser.mjs';
resetDom();
const { fullCover, forgetCovers } = await import('../src/ui/cover-full.js');
const read = (p) => readFileSync(new URL('../src/' + p, import.meta.url), 'utf8');

/* a canvas that remembers what is drawn on it (enough for makeCover's art and titles) */
function withCanvases(fn){
  const made = [], was = document.createElement;
  document.createElement = (tag) => {
    const e = was.call(document, tag);
    if (tag === 'canvas'){
      const log = []; e.log = log; made.push(e);
      e.getContext = () => new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 100 }) : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop(){} }) : (...a) => { log.push(k); }, set: () => true });
    }
    return e;
  };
  try { return fn(made); } finally { document.createElement = was; }
}

test('a cover is two canvases of the size asked, the art and the cover with its title; the last two are kept, so a second pick of the same game costs nothing', () => {
  forgetCovers();
  withCanvases((made) => {
    const g = { id: 'someone-elses-game', name: 'Moon Hop', accent: '#6d5efc', store: { icon: { cols: ['#112233', '#334455'] } } };
    const c = fullCover(g, { w: 1920, h: 1080 });
    assert.ok(c && c.art && c.cover && c.art !== c.cover, 'two pictures');
    assert.equal(c.w, 1920); assert.equal(c.h, 1080);
    assert.ok(c.art.width === 1920 && c.art.height === 1080 && c.cover.width === 1920 && c.cover.height === 1080, 'the screen\'s own shape');
    const n = made.length;
    assert.equal(fullCover(g, { w: 1920, h: 1080 }), c, 'kept');
    assert.equal(made.length, n, 'and nothing was drawn again');
    const wide = fullCover(g, { w: 1920, h: 1200 });
    assert.equal(wide.h, 1200, 'a 16:10 screen gets its own shape');
    /* the title is on the cover, not on the art: the cover canvas had text drawn on it (a title style), the art had none */
    assert.ok(c.cover.log.includes('fillText') || c.cover.log.includes('strokeText'), 'the title lettering is on the cover');
    assert.ok(!c.art.log.includes('fillText'), 'and not on the art');
  });
  forgetCovers();
});

test('a game with no painted art uses the picture its tile already shows (cut to fill, never stretched) or generated art in its look\'s colours; a game made in Create draws its own world', () => {
  const cov = read('ui/covers.js'), full = read('ui/cover-full.js');
  assert.match(cov, /k = Math\.max\(w \/ iw, h \/ ih\)/, 'a picture is cut to fill the cover, not stretched');
  assert.match(full, /shotImage\(g\)[\s\S]*generatedArt\(looks\(g\), w, h\)/, 'the tile\'s saved art, else generated art');
  assert.match(full, /g\.made && g\.made\.creation[\s\S]*madeCoverLayers/, 'a made game draws its world');
  assert.match(full, /hasArt\(g\.id\)[\s\S]*makeCover\(g, \{ w, h \}\)/, 'a built-in game draws its own art at that size');
  assert.equal(fullCover(null), null);
});
