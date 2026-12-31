/* Commander Nova on the radio: a lilac Cubo with silver hair, a headset and a
   flight suit (the painted 'nova-portrait', on the ship's bridge), shown
   as a far-off video call with a weak signal - the colours split a
   little apart, rows of the picture jumping sideways now and then, grain
   and scan lines, SIGNAL WEAK blinking, one bar of signal.

   novaFeed(c, x, y, w, h, t, talking): her feed in that box. Returns
   false where there's nothing to paint (node tests, or her picture still
   loading): the window stays empty. */

import { pic } from '../../../kit/index.js';

const mk = (w, h) => {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); if (!cv.getContext) return null;
  cv.width = Math.max(1, w); cv.height = Math.max(1, h); return cv.getContext('2d') ? cv : null;
};

/* The feed, built for a box size: three colour-split copies of her (red,
   green, blue), so the split costs three draws a frame; and a few frames
   of grain, with the scan lines, to cycle. */
const FEEDS = new Map();
function feedFor(w, h){
  const key = `${w}x${h}`, P = pic('nova-portrait');
  if (!P) return null;
  if (FEEDS.has(key)) return FEEDS.get(key);
  if (!mk(1, 1)) return null;
  const s = Math.max(w / 600, h / 600) * 1.02, ox = (w - 600 * s) / 2, oy = (h - 600 * s) / 2 + h * 0.03;
  const base = mk(w, h), bc = base.getContext('2d');
  /* (brightened a little: the split and the grain darken it) */
  try { bc.filter = 'brightness(1.25) contrast(1.05)'; } catch (e){}
  bc.drawImage(P, ox, oy, 600 * s, 600 * s); bc.filter = 'none';
  const chans = ['#ff0000', '#00ff00', '#0000ff'].map(col => { const cv = mk(w, h), cc = cv.getContext('2d'); cc.drawImage(base, 0, 0); cc.globalCompositeOperation = 'multiply'; cc.fillStyle = col; cc.fillRect(0, 0, w, h); return cv; });
  const grain = [0, 1, 2, 3].map(() => { const cv = mk(w, h), gc = cv.getContext('2d'), d = gc.createImageData(w, h), p = d.data; for (let i = 0; i < p.length; i += 4){ const n = Math.random() * 255; p[i] = p[i + 1] = p[i + 2] = n; p[i + 3] = 34; } gc.putImageData(d, 0, 0); gc.fillStyle = 'rgba(0,0,0,.22)'; for (let k = 0; k < h; k += 3) gc.fillRect(0, k, w, 1); return cv; });
  const mix = mk(w, h);
  const f = { chans, grain, mix };
  FEEDS.set(key, f); return f;
}

/* A little random that holds still for a moment: glitches come in bursts. */
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export function novaFeed(c, x, y, w, h, t, talking){
  w = Math.round(w); h = Math.round(h);
  const f = feedFor(w, h); if (!f) return false;
  const m = f.mix.getContext('2d');
  /* the colours split, wavering */
  const tick = Math.floor(t * 10), burst = hash(Math.floor(t * 1.3)) > 0.6;
  const dx = Math.max(1, w * 0.008) * (1 + (burst ? 1.5 : 0) + Math.sin(t * 3));
  m.globalCompositeOperation = 'source-over'; m.fillStyle = '#000'; m.fillRect(0, 0, w, h);
  m.globalCompositeOperation = 'lighter';
  m.drawImage(f.chans[0], -dx, 0); m.drawImage(f.chans[1], 0, 0); m.drawImage(f.chans[2], dx, 0);
  m.globalCompositeOperation = 'source-over';
  /* rows of the picture jumping sideways, in bursts */
  if (burst) for (let k = 0; k < 5; k++){ const r = hash(tick * 7 + k), yy = r * h, hh = 3 + hash(tick * 3 + k) * h * 0.06, sx = (hash(tick * 11 + k) - 0.5) * w * 0.15; m.drawImage(f.mix, 0, yy, w, hh, sx, yy, w, hh); }
  /* grain, scan lines, a faint bright line rolling down */
  m.drawImage(f.grain[tick % 4], 0, 0);
  m.fillStyle = 'rgba(255,255,255,.12)'; m.fillRect(0, ((t * 0.25) % 1) * h, w, Math.max(2, h * 0.012));
  c.drawImage(f.mix, x, y);
  /* a dark strip along the bottom, so what's on it can be read */
  c.fillStyle = 'rgba(5,12,30,.7)'; c.fillRect(x, y + h * 0.82, w, h * 0.18);
  /* talking: a little voice meter, bottom right, jumping with her words */
  if (talking){ c.save(); for (let k = 0; k < 7; k++){ const v = 0.25 + 0.75 * Math.abs(Math.sin(t * (9 + k * 1.7) + k)); c.fillStyle = 'rgba(127,243,255,.9)'; const bw = w * 0.012, bh = h * 0.1 * v; c.fillRect(x + w * 0.62 + k * bw * 1.8, y + h * 0.93 - bh, bw, bh); } c.restore(); }
  /* SIGNAL WEAK, blinking; one bar of four */
  const fs = Math.round(h * 0.085);
  c.save(); c.textBaseline = 'middle';
  if (Math.floor(t * 1.6) % 2 === 0){ c.font = `800 ${fs}px Fredoka, sans-serif`; c.textAlign = 'left'; c.fillStyle = '#ff6b6b'; c.fillText('SIGNAL WEAK', x + w * 0.05, y + h * 0.9); }
  for (let k = 0; k < 4; k++){ c.fillStyle = k < 1 ? '#ff6b6b' : 'rgba(255,255,255,.3)'; const bw = w * 0.018; c.fillRect(x + w * 0.83 + k * bw * 1.6, y + h * 0.93 - (k + 1) * h * 0.022, bw, (k + 1) * h * 0.022); }
  c.restore();
  return true;
}
