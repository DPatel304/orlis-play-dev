/* Pictures made once and laid down many times: the drawing-speed helpers.

   On a computer with no graphics chip the canvas does its work pixel by pixel, and the costly things are the big ones: a gradient over the
   whole screen costs about as much as everything else a frame draws, a picture scaled up the same. So the games bake those into small
   canvases once and lay them down (an unscaled picture is a plain copy). Nothing here draws anything the games did not already draw; it is
   the same picture, got another way.

   The sprites live in one least-recently-used cache with a memory cap (CAP bytes in all, four bytes a pixel), emptied when the window changes
   size. Keys say everything that makes the picture different (sizes, colours), so a hit is always the right picture. Where there is no
   canvas to bake on (the tests' small DOM) every helper returns false / null and the caller draws the long way.

   Nothing in here ever touches the camera's picture; the sprites are painted from numbers and colours only. No Math.random. */

export const CAP = 96 * 1024 * 1024;
const cache = new Map();                    /* key -> { cv, bytes } in least-recently-used order (Map keeps insertion order) */
let used = 0, hits = 0, misses = 0;

/* A canvas to paint on: the page's own, or in a downloaded game's worker (which has no page) an OffscreenCanvas, which draws the same, so
   a packaged game bakes its sprites, tints and glows as a built-in one does (2026-12-17). null where there is neither (the tests' Node). */
export function newCanvas(w, h){
  let cv = null;
  if (typeof document !== 'undefined' && document.createElement) cv = document.createElement('canvas');
  else if (typeof OffscreenCanvas === 'function') cv = new OffscreenCanvas(1, 1);
  if (!cv || !cv.getContext) return null;
  cv.width = Math.max(1, w | 0); cv.height = Math.max(1, h | 0);
  return cv;
}
const make = newCanvas;

/* The sprite for `key`: w x h pixels, painted by paint(ctx) the first time. null when there is no canvas to make one on (or it would not fit). */
export function sprite(key, w, h, paint){
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  const e = cache.get(key);
  if (e){ cache.delete(key); cache.set(key, e); hits++; return e.cv; }
  const bytes = w * h * 4;
  if (bytes > CAP / 2) return null;
  const cv = make(w, h);
  if (!cv) return null;
  const g = cv.getContext('2d');
  if (!g) return null;
  misses++;
  paint(g, w, h);
  cache.set(key, { cv, bytes }); used += bytes;
  while (used > CAP && cache.size > 1){
    const [k, old] = cache.entries().next().value;
    cache.delete(k); used -= old.bytes;
  }
  return cv;
}
/* The sprite for `key` if there is one (and it counts as used just now), else null. */
export function peek(key){
  const e = cache.get(key);
  if (!e) return null;
  cache.delete(key); cache.set(key, e); hits++;
  return e.cv;
}
/* "Have I seen this key lately?" - for pictures that may or may not ever come round again: the first time is made and thrown away, the second kept.
   (A key is a few dozen characters; the last 4096 are remembered.) */
const seen = new Set();
export function again(key){
  if (seen.has(key)) return true;
  seen.add(key);
  if (seen.size > 4096) seen.delete(seen.values().next().value);
  return false;
}
export function clearSprites(){ cache.clear(); used = 0; seen.clear(); }
/* what the caches hold and how they are doing (the speed tools print this) */
export const spriteStats = () => ({ entries: cache.size, bytes: used, hits, misses, cap: CAP });
/* every sprite's key and size in bytes, the least recently used first (the speed tools use it to see what is taking the memory) */
export const spriteList = () => [...cache].map(([k, e]) => [k, e.bytes]);
if (typeof window !== 'undefined' && window.addEventListener) window.addEventListener('resize', clearSprites);

const r3 = (v) => Math.round(v * 1000) / 1000;
const stopKey = (stops) => stops.map(s => s[0] + ':' + s[1]).join(',');

/* Fill the rectangle (x, y, w, h) with a gradient that changes only from top to bottom: the same as
     g = c.createLinearGradient(0, y0, 0, y1); stops...; c.fillStyle = g; c.fillRect(x, y, w, h)
   stops: [[offset, css colour], ...]. The gradient is baked into a one-pixel-wide strip, one row for each pixel of height, and the strip is
   stretched across the width (a stretch of a plain colour is a copy, the gradient itself costs 10 times as much). The strip covers whole pixel
   rows, so a rectangle that starts or ends part-way through a row is drawn to the row's edge (the gradients this is used on fade out at both ends). */
export function vband(c, x, y, w, h, y0, y1, stops){
  const top = Math.floor(y), rows = Math.max(1, Math.ceil(y + h) - top);
  /* (kept the second time it is asked for: one that moves on every frame, as a walker's horizon does, never comes round again, and making its strip costs four times what the plain fill does) */
  const key = 'v|' + rows + '|' + r3(y0 - top) + '|' + r3(y1 - top) + '|' + stopKey(stops), s = peek(key) || again(key) && sprite(key, 1, rows, (g) => {
    const gr = g.createLinearGradient(0, y0 - top, 0, y1 - top);
    for (const [o, col] of stops) gr.addColorStop(o, col);
    g.fillStyle = gr; g.fillRect(0, 0, 1, rows);
  });
  if (!s || !c.drawImage) return false;
  /* (the nearest row, not a blend of two: faster when the canvas is turned or scaled, and a gradient is smooth enough that nobody can tell) */
  const smooth = c.imageSmoothingEnabled; c.imageSmoothingEnabled = false;
  c.drawImage(s, 0, 0, 1, rows, x, top, w, rows);
  c.imageSmoothingEnabled = smooth;
  /* (and the fill colour is left as the plain fill would leave it: the gradient. Some drawing after it relies on that, a puddle that never shows
     because it was drawn in the gradient's colours; the picture must not change) */
  const g = c.createLinearGradient(0, y0, 0, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  c.fillStyle = g;
  return true;
}

/* A picture scaled to the canvas once: `src` (a canvas) drawn to fill w x h, kept at that size so it can be laid down unscaled. `id` names the
   picture (the same id with the same size is the same picture). */
export function scaledTo(id, src, w, h){
  return sprite('s|' + id + '|' + Math.ceil(w) + 'x' + Math.ceil(h), w, h, (g) => { g.drawImage(src, 0, 0, w, h); });
}

/* The same, through the shape already built as the current path: c.save(); c.clip(); vband(...); c.restore(). Where a gradient fills a big shape (a
   hillside, a road), the cost is the same as for a rectangle, so the baked strip is laid down inside the shape's edge instead. The path is left as it was. */
export function vbandIn(c, x, y, w, h, y0, y1, stops){
  c.save(); c.clip();
  const ok = vband(c, x, y, w, h, y0, y1, stops);
  c.restore();
  if (ok){ const g = c.createLinearGradient(0, y0, 0, y1); for (const [o, col] of stops) g.addColorStop(o, col); c.fillStyle = g; }
  return ok;
}
