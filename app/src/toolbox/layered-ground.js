/* LAYERED GROUND (the owner, 2026-12-11: "Perhaps backgrounds can be a few layers? The sky is the background and all it has is a sky.
   Then we can put a hill layer on top, and a seperate other hill layer on top of that? I'm thinking of ways to make games load faster and
   to reuse assets"). The sky is code; the land is three shared painted strips, far to near: 'layer-far' (pale distant hills),
   'layer-mid' (rolling green hills), 'layer-near' (the meadow in front, grass and little flowers). Each strip is see-through above its
   ridge, repeats left to right (its two halves mirror each other) and is mid-tone, so any game can use any of them, at any height, tinted
   or not, and stand its own trees and props on them. Swapping one picture swaps it in every game.

   drawLayer(c, W, H, id, bottom, h, o): one strip across the screen, its bottom at `bottom` and h tall (shares of H); below its bottom,
   its own bottom colour carries on down to the screen's edge, so no sky shows between layers. o.shift: slide it along (share of its own
   width, for a different stretch of hills); o.wide: stretch it sideways (2 = half as many hills); o.tint + o.amt: a veil of a palette colour over it (autumn, dusk);
   o.lit: the sun on it, 0..1 of the way to a sunny green (for strips that slide; a theme's still land is lit in toolbox/themes.js).
   ridgeAt(id, W, H, x, bottom, h, o): where that strip's top is at x (pixels), to stand a tree on it. */
import { aiOn, pic } from './art-slots.js';
import { newCanvas } from './draw-cache.js';
import { sunny } from './sunlight.js';

const TILE = 8;      /* (a strip's width is TILE times its height: its pictures are 8:1) */
const tints = new WeakMap(), bottoms = new Map(), edges = new Map();
/* (kept per picture: a downloaded game's pictures are ImageBitmaps, which have no src to tell them apart by) */
function veiled(im, col, amt){
  if (!col || !(amt > 0)) return im;
  let mine = tints.get(im); if (!mine){ mine = new Map(); tints.set(im, mine); }
  const key = col + '|' + Math.round(amt * 100); let cv = mine.get(key);
  if (!cv){
    cv = newCanvas(im.width, im.height); if (!cv) return im;
    const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    g.globalCompositeOperation = 'source-atop'; g.globalAlpha = amt; g.fillStyle = col; g.fillRect(0, 0, cv.width, cv.height);
    mine.set(key, cv);
  }
  return cv;
}
/* the strip's bottom rows squeezed to a few pixels: stretched down below it, they carry its colours on smoothly (no streaks) */
function bottomOf(src){
  let v = bottoms.get(src);
  if (!v && (v = newCanvas(32, 1))){
    v.getContext('2d').drawImage(src, 0, src.height - 3, src.width, 3, 0, 0, 32, 1);
    bottoms.set(src, v);
  }
  return v;
}
export const layersOn = (...ids) => (ids.length ? ids : ['layer-far', 'layer-mid', 'layer-near']).every(id => aiOn(id));

export function drawLayer(c, W, H, id, bottom, h, o = {}){
  const im = pic(id); if (!im) return false;
  const src = veiled(o.lit ? sunny(im, o.lit, { edge: 0.12 }) : im, o.tint, o.amt), sh = h * H, sw = sh * TILE * (o.wide || 1), top = bottom * H - sh;
  let x0 = -(((o.shift || 0) % 1 + 1) % 1) * sw;
  for (let x = x0; x < W; x += sw - 1) c.drawImage(src, x, top, sw, sh);
  if (bottom < 1){
    const b = bottomOf(src);
    if (b) for (let x = x0; x < W; x += sw - 1) c.drawImage(b, 1, 0, 30, 1, x, bottom * H - 1, sw, H - bottom * H + 1);
  }
  return true;
}
export function ridgeAt(id, W, H, x, bottom, h, o = {}){
  const im = pic(id); if (!im) return bottom * H;
  let e = edges.get(im);
  if (!e){
    e = new Float32Array(257);
    try {
      const cv = newCanvas(im.width, im.height);
      const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height).data;
      for (let k = 0; k <= 256; k++){
        const px = Math.min(cv.width - 1, Math.round(k / 256 * (cv.width - 1)));
        let y = 0; while (y < cv.height && d[(y * cv.width + px) * 4 + 3] < 128) y++;
        e[k] = y / cv.height;
      }
    } catch { /* (unreadable: its top edge) */ }
    edges.set(im, e);
  }
  const sh = h * H, sw = sh * TILE * (o.wide || 1), u = ((x / sw + (o.shift || 0)) % 1 + 1) % 1, v = u * 256, k = Math.min(255, Math.floor(v));
  return bottom * H - sh + (e[k] + (e[k + 1] - e[k]) * (v - k)) * sh;
}
