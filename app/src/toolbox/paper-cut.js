/* The paper cut for the app (not for the creator kit - see avatar-art.js setPaperCut): a thin cream paper edge and a soft shadow around the
   character. The figure is drawn flat into a scratch canvas; a cream copy of its shape is laid down at eight small offsets (the edge), the
   first with a soft shadow; then the figure on top.

   That is a lot of canvas work for one figure (on a computer with no graphics chip, 5 to 15 ms for a big one), so:
   - the finished cut (edge, shadow and figure) is kept, by a key made from every drawing command the figure makes (a "recording" of the figure
     drawn into a pretend canvas, hashed), so the same picture drawn again - a still of a move, a portrait, a standing character that is breathing in
     steps - is just a copy. Kept in the shared sprite cache (draw-cache.js: least recently used, capped at 96 MB, emptied when the window changes size).
   - one that is not kept (posed by the camera, which never repeats) is still made faster: for a big figure the edge is laid at whole-pixel offsets
     (a copy, not a blend) and the soft shadow is made at half size and stretched back, and the whole thing is put on the screen on a whole pixel.
   - a figure on a turned or squashed canvas (a lean) uses the kept cut too, laid down turned.
   - anything unusual (a fading canvas, a filter, a turned one whose cut is not kept) is drawn the way it always was (cutPlain).
   Nothing here looks at the camera (the figure is drawn from numbers) and nothing uses Math.random. */
import { color, alpha } from '../games/assets/palette.js';
import { setPaperCut } from './avatar-art.js';
import { sprite, peek, again as seenBefore, newCanvas } from './draw-cache.js';

const scratch = [null, null, null];
const EDGE = 2;                                /* spare pixels past the corner, cleared with it: a scaled copy blends in the pixel next door, and an older figure's left a thin line there */
function sheet(i, w, h){
  w += EDGE; h += EDGE;
  if (!scratch[i]){ scratch[i] = newCanvas(w, h); if (!scratch[i]) return null; }
  const cv = scratch[i]; if (cv.width < w) cv.width = w; if (cv.height < h) cv.height = h;
  return cv;
}

/* The scratch sheets only ever grow, so only the corner a figure uses (w x h) is cleared and copied: work over the whole sheet would cost as much
   as the biggest figure ever drawn, for every figure after it. */
const MAX_SHEET = 24 * 1024 * 1024;
/* the cream shape of the figure on sheet A (w x h), in the corner bw x bh of sheet B (a 'copy' draw would clear the whole of B) */
function stencil(b, A, w, h, cream, bw = w, bh = h){
  b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, bw + EDGE, bh + EDGE); b.drawImage(A, 0, 0, w, h, 0, 0, bw, bh);
  b.globalCompositeOperation = 'source-in'; b.fillStyle = cream; b.fillRect(0, 0, bw, bh); b.globalCompositeOperation = 'source-over';
}

/* ---------- the way it always was (for anything unusual) ---------- */
function cutPlain(c, box, S, flat, sc){
  const k = Math.min(3, Math.max(0.25, sc)), e = S * 0.009, pad = e + S * 0.06;
  const bx = box[0] - pad, by = box[1] - pad, w = Math.ceil((box[2] + pad * 2) * k), h = Math.ceil((box[3] + pad * 2) * k);
  /* (a figure far bigger than the screen - one right in front of a game's camera - is drawn without its edge: its scratch sheets would be hundreds
     of megabytes, kept for good, and every paper cut after it would work over all of that; the playtest of 2026-12-13 found 8179 x 7380 in Big Swing) */
  if (w * h * 4 > MAX_SHEET) return flat(c);
  const A = sheet(0, w, h), B = sheet(1, w, h);
  if (!A || !B || !A.getContext) return flat(c);
  const a = A.getContext('2d'); a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, w + EDGE, h + EDGE);
  a.setTransform(k, 0, 0, k, -bx * k, -by * k);
  flat(a);
  const b = B.getContext('2d'); stencil(b, A, w, h, color('shade.card'));
  const sw = w / k, sh = h / k;
  c.save();
  for (let i = 0; i < 8; i++){
    const an = i / 8 * Math.PI * 2;
    if (i === 0){ c.shadowColor = alpha('shade.shadow', 0.26); c.shadowBlur = S * 0.014 * sc; c.shadowOffsetX = S * 0.04 * sc; c.shadowOffsetY = S * 0.04 * sc; }
    else { c.shadowColor = 'transparent'; c.shadowBlur = 0; c.shadowOffsetX = 0; c.shadowOffsetY = 0; }
    c.drawImage(B, 0, 0, w, h, bx + Math.cos(an) * e, by + Math.sin(an) * e, sw, sh);
  }
  c.restore();
  c.drawImage(A, 0, 0, w, h, bx, by, sw, sh);
}

/* ---------- the recording: every drawing command a figure makes, boiled down to one key ---------- */
const f64 = new Float64Array(1), u32 = new Uint32Array(f64.buffer);
const CALLS = ['save', 'restore', 'translate', 'rotate', 'scale', 'transform', 'setTransform', 'resetTransform', 'beginPath', 'closePath', 'moveTo', 'lineTo',
  'quadraticCurveTo', 'bezierCurveTo', 'arc', 'arcTo', 'ellipse', 'rect', 'roundRect', 'fill', 'stroke', 'clip', 'fillRect', 'strokeRect', 'clearRect',
  'fillText', 'strokeText', 'setLineDash'];
const SETS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'globalAlpha', 'globalCompositeOperation', 'shadowColor', 'shadowBlur',
  'shadowOffsetX', 'shadowOffsetY', 'font', 'textAlign', 'textBaseline', 'lineDashOffset', 'imageSmoothingEnabled', 'filter'];
class Recording {
  constructor(){ this.h1 = 0x811c9dc5 | 0; this.h2 = 0x9747b28c | 0; this.n = 0; this.bad = false; this.vals = Object.create(null); }
  mix(x){ this.h1 = Math.imul(this.h1 ^ x, 0x01000193); this.h2 = (Math.imul(this.h2 + x, 0x85ebca6b) ^ (this.h2 >>> 15)) | 0; }
  any(v){
    const t = typeof v;
    if (t === 'number'){ f64[0] = v; this.mix(u32[0]); this.mix(u32[1]); }
    else if (t === 'string'){ for (let i = 0; i < v.length; i++) this.mix(v.charCodeAt(i)); this.mix(v.length + 7); }
    else if (t === 'boolean') this.mix(v ? 11 : 13);
    else if (Array.isArray(v)){ this.mix(17); for (const q of v) this.any(q); }
    else if (v === undefined || v === null) this.mix(19);
    else this.bad = true;                          /* (a gradient, a picture: not something this knows how to key) */
  }
  call(id, a){ this.n++; this.mix(id); for (let i = 0; i < a.length; i++) this.any(a[i]); this.mix(23); }
  key(){ return (this.h1 >>> 0).toString(36) + (this.h2 >>> 0).toString(36) + '.' + this.n; }
}
CALLS.forEach((name, id) => { Recording.prototype[name] = function (...a){ this.call(id + 1, a); }; });
SETS.forEach((name, id) => Object.defineProperty(Recording.prototype, name, { get(){ return this.vals[name]; }, set(v){ this.vals[name] = v; this.call(100 + id, [v]); } }));
/* the key for a figure, or null if it cannot be keyed (it draws something other than lines, shapes and colours) */
function recordKey(flat){
  const r = new Recording();
  try { flat(r); } catch { return null; }
  return r.bad ? null : r.key();
}

/* ---------- the cut ---------- */
const BIG = 2.5;                             /* the edge, in pixels, from which it is laid at whole-pixel offsets */
function cut(c, box, S, flat, sc, again = true){
  const m = c.getTransform ? c.getTransform() : null;
  let k = Math.min(3, Math.max(0.25, sc));
  /* a canvas that is moved and scaled evenly is what the fast way can do exactly; on a turned or squashed one only a kept cut is used, laid down turned */
  const even = m && Math.abs(m.b) <= 1e-9 && Math.abs(m.c) <= 1e-9 && m.a > 0 && Math.abs(m.a - m.d) <= 1e-6 * m.a && Math.abs(k - sc) <= 1e-9;
  if (!m || !(even || again) || c.globalAlpha !== 1 || c.globalCompositeOperation !== 'source-over' || (c.filter && c.filter !== 'none')) return cutPlain(c, box, S, flat, sc);
  if (!even) k = Math.round(k * 1e4) / 1e4;      /* (a turn's scale wobbles in its last digits, and the key must not) */
  const e = S * 0.009, pad = e + S * 0.06;
  let bx = box[0] - pad, by = box[1] - pad, w = Math.ceil((box[2] + pad * 2) * k), h = Math.ceil((box[3] + pad * 2) * k);
  if (even && !again){ bx = (Math.floor(m.a * bx + m.e) - m.e) / m.a; by = (Math.floor(m.d * by + m.f) - m.f) / m.d; w++; h++; }      /* (its box follows its pose: on a whole pixel, so it never shakes) */
  if (w * h * 4 > MAX_SHEET || !sheet(0, w, h)) return cutPlain(c, box, S, flat, sc);
  const big = e * k >= BIG;
  const cream = color('shade.card'), shade = alpha('shade.shadow', 0.26);
  const paint = (g, x, y) => compose(g, flat, S, k, e, bx, by, w, h, big, cream, shade, x == null, x || 0, y || 0);
  let C = null;
  if (again){
    const rk = recordKey(flat);
    if (rk){
      const key = 'cut|' + rk + '|' + S + '|' + box[2] + 'x' + box[3] + '|' + k + '|' + cream + '|' + shade;
      /* (kept the second time it is seen, not the first: a figure that never comes round again must not fill the cache) */
      C = peek(key) || (seenBefore(key) ? sprite(key, w, h, (g) => paint(g)) : null);
    }
  }
  if (!C && !even) return cutPlain(c, box, S, flat, sc);
  const at = (v) => big ? Math.round(v) : v, X = at(m.a * bx + m.e), Y = at(m.d * by + m.f);      /* (on a whole pixel: a copy, where a half-pixel position is a blend of every pixel with its neighbours) */
  if (!C){ c.save(); paint(c, X, Y); c.restore(); return; }      /* (not kept: laid straight on the screen) */
  if (big && even){
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(C, 0, 0, w, h, X, Y, w, h);
    c.restore();
  } else c.drawImage(C, 0, 0, w, h, bx, by, w / k, h / k);
}

/* the edge, the shadow and the figure, in pixels (the figure at scale k with its box's corner at x, y: a sprite's corner, or where it goes on the screen) */
function compose(g, flat, S, k, e, bx, by, w, h, big, cream, shade, kept, x, y){
  const hw = Math.ceil(w / 2), hh = Math.ceil(h / 2), half = big && !kept, [bw, bh] = half ? [hw, hh] : [w, h];
  const A = sheet(0, w, h), B = sheet(1, bw, bh);
  const a = A.getContext('2d'); a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(0, 0, w + EDGE, h + EDGE);
  a.setTransform(k, 0, 0, k, -bx * k, -by * k);
  flat(a);
  const b = B.getContext('2d'); stencil(b, A, w, h, cream, bw, bh);
  g.setTransform(1, 0, 0, 1, x, y);
  const blur = S * 0.014 * k, off = S * 0.04 * k, r = e * k;
  if (big){
    const stamp = (to, r, round) => { for (let i = 0; i < 8; i++){ const an = i / 8 * Math.PI * 2; to.drawImage(B, 0, 0, bw, bh, round(Math.cos(an) * r), round(Math.sin(an) * r), bw, bh); } };
    /* the shadow of the first stamp, made at half size (a soft shadow does not need the pixels) and stretched back; only the shadow lands (the shape
       itself is drawn far off to one side and its shadow thrown back). A figure that is not kept has its edge made there too: a quarter of the pixels, eight times over */
    const FAR = 4096, q = sheet(2, hw, hh).getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, hw + EDGE, hh + EDGE);
    q.save(); q.shadowColor = shade; q.shadowBlur = blur / 2; q.shadowOffsetX = FAR + off / 2; q.shadowOffsetY = off / 2;
    q.drawImage(B, 0, 0, bw, bh, r / 2 - FAR, 0, hw, hh); q.restore();
    if (half) stamp(q, r / 2, Number);
    g.drawImage(scratch[2], 0, 0, hw, hh, 0, 0, hw * 2, hh * 2);
    if (!half) stamp(g, r, Math.round);
  } else {
    g.save();
    for (let i = 0; i < 8; i++){
      const an = i / 8 * Math.PI * 2;
      if (i === 0){ g.shadowColor = shade; g.shadowBlur = blur; g.shadowOffsetX = off; g.shadowOffsetY = off; }
      else { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetX = 0; g.shadowOffsetY = 0; }
      g.drawImage(B, 0, 0, w, h, Math.cos(an) * r, Math.sin(an) * r, w, h);
    }
    g.restore();
  }
  g.drawImage(A, 0, 0, w, h, 0, 0, w, h);
}
export const installPaperCut = () => setPaperCut(cut);
installPaperCut();
